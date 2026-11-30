import { useState } from 'react'
import { topics, tasks, tasksByTopic, taskById } from '../data/roadmap'
import type { TaskStatus } from '../data/roadmap'

type Filter = TaskStatus | 'all'

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'planned', label: 'Planned' },
  { id: 'in-progress', label: 'In progress' },
  { id: 'done', label: 'Done' },
]

const STATUS_LABEL: Record<TaskStatus, string> = {
  planned: 'planned',
  'in-progress': 'in progress',
  done: 'done',
}

function resolveTitles(ids: string[]): string[] {
  return ids.map((id) => taskById(id)?.title ?? id)
}

export default function RoadmapView() {
  const [filter, setFilter] = useState<Filter>('all')
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ '00-foundations': true })
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const doneCount = tasks.filter((t) => t.status === 'done').length
  const selected = selectedId ? taskById(selectedId) : undefined

  const toggle = (id: string) => setExpanded((e) => ({ ...e, [id]: !e[id] }))

  return (
    <div className="grid grid-2" style={{ alignItems: 'start' }}>
      <div>
        <div className="filter-row">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              className={`chip ${filter === f.id ? 'active' : ''}`}
              onClick={() => setFilter(f.id)}
              aria-pressed={filter === f.id}
            >
              {f.label}
            </button>
          ))}
          <span className="muted" style={{ alignSelf: 'center', fontSize: '0.8rem' }}>
            {doneCount}/{tasks.length} tasks done
          </span>
        </div>

        {topics.map((topic) => {
          const topicTasks = tasksByTopic(topic.id).filter(
            (t) => filter === 'all' || t.status === filter,
          )
          if (filter !== 'all' && topicTasks.length === 0) return null
          const isOpen = !!expanded[topic.id]
          return (
            <section className="topic" key={topic.id} data-testid={`topic-${topic.id}`}>
              <div className="topic-head" onClick={() => toggle(topic.id)}>
                <span className="phase">Phase {topic.phase}</span>
                <span className="title">{topic.title}</span>
                <span className="module">{topic.module}</span>
                <span className="spacer" />
                <span className="muted" style={{ fontSize: '0.74rem' }}>
                  {topic.taskIds.length} tasks
                </span>
              </div>
              {isOpen && (
                <div className="topic-body">
                  <p className="purpose">{topic.purpose}</p>
                  {topic.budget && (
                    <p className="muted" style={{ fontSize: '0.76rem' }}>
                      Budget: {topic.budget}
                    </p>
                  )}
                  <ul className="task-list">
                    {topicTasks.map((task) => (
                      <li
                        key={task.id}
                        className={`task-item ${selectedId === task.id ? 'selected' : ''}`}
                        onClick={() => setSelectedId(task.id)}
                        data-testid={`task-${task.id}`}
                      >
                        <div className="task-top">
                          <span className="task-id">{task.id}</span>
                          <span className="task-title">{task.title}</span>
                          <span className={`status ${task.status}`}>{STATUS_LABEL[task.status]}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )
        })}
      </div>

      <aside className="card" style={{ position: 'sticky', top: 80 }}>
        <h2>Task details</h2>
        {selected ? (
          <div>
            <h3>
              {selected.id} — {selected.title}
            </h3>
            <span className={`status ${selected.status}`}>{STATUS_LABEL[selected.status]}</span>
            <p className="muted" style={{ fontSize: '0.86rem' }}>
              {selected.summary}
            </p>
            <div className="task-detail">
              <div>
                <strong>Depends on:</strong>{' '}
                {selected.dependsOn.length
                  ? resolveTitles(selected.dependsOn).map((t) => (
                      <span key={t} className="pill">
                        {t}
                      </span>
                    ))
                  : '—'}
              </div>
              <div className="dep">
                <strong>Enables:</strong>{' '}
                {selected.enables.length
                  ? resolveTitles(selected.enables).map((t) => (
                      <span key={t} className="pill">
                        {t}
                      </span>
                    ))
                  : '—'}
              </div>
            </div>
          </div>
        ) : (
          <p className="muted">Select a task to inspect its dependencies and outputs.</p>
        )}
      </aside>
    </div>
  )
}
