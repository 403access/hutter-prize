//! Budget gates for the hard Hutter Prize limits (task 05-02).

/// Contest / project budget limits.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct BudgetLimits {
    /// Shipped decoder binary bytes.
    pub decoder_binary_bytes: u64,
    /// Archive + decoder score ceiling (record + 1 byte).
    pub archive_bytes: u64,
    /// Peak RSS for decompression.
    pub peak_rss_bytes: u64,
    /// CPU seconds for decompression.
    pub cpu_seconds: f64,
}

impl Default for BudgetLimits {
    fn default() -> Self {
        Self {
            decoder_binary_bytes: 2_500_000,
            archive_bytes: 100_424_672,
            peak_rss_bytes: 6 * 1024 * 1024 * 1024,
            cpu_seconds: 35.0 * 3600.0,
        }
    }
}

/// Measured metrics; `None` means "not measured".
#[derive(Debug, Clone, Copy, PartialEq, Default)]
pub struct BudgetMetrics {
    /// Shipped binary size.
    pub decoder_binary_bytes: Option<u64>,
    /// Archive size.
    pub archive_bytes: Option<u64>,
    /// Peak RSS.
    pub peak_rss_bytes: Option<u64>,
    /// CPU time.
    pub cpu_seconds: Option<f64>,
}

/// One exceeded budget.
#[derive(Debug, Clone, PartialEq)]
pub struct Violation {
    /// Metric name.
    pub metric: &'static str,
    /// Actual value formatted for display.
    pub actual: String,
    /// Limit formatted for display.
    pub limit: String,
}

/// Checks measured metrics against the limits.
#[must_use]
pub fn check_budgets(limits: BudgetLimits, metrics: BudgetMetrics) -> Vec<Violation> {
    let mut violations = Vec::new();
    if let Some(actual) = metrics.decoder_binary_bytes
        && actual > limits.decoder_binary_bytes
    {
        violations.push(Violation {
            metric: "decoder_binary_bytes",
            actual: actual.to_string(),
            limit: limits.decoder_binary_bytes.to_string(),
        });
    }
    if let Some(actual) = metrics.archive_bytes
        && actual >= limits.archive_bytes
    {
        violations.push(Violation {
            metric: "archive_bytes",
            actual: actual.to_string(),
            limit: limits.archive_bytes.to_string(),
        });
    }
    if let Some(actual) = metrics.peak_rss_bytes
        && actual > limits.peak_rss_bytes
    {
        violations.push(Violation {
            metric: "peak_rss_bytes",
            actual: actual.to_string(),
            limit: limits.peak_rss_bytes.to_string(),
        });
    }
    if let Some(actual) = metrics.cpu_seconds
        && actual > limits.cpu_seconds
    {
        violations.push(Violation {
            metric: "cpu_seconds",
            actual: format!("{actual:.3}"),
            limit: format!("{:.3}", limits.cpu_seconds),
        });
    }
    violations
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn budget_check_reports_violations() {
        let limits = BudgetLimits::default();
        let violations = check_budgets(
            limits,
            BudgetMetrics {
                decoder_binary_bytes: Some(limits.decoder_binary_bytes + 1),
                archive_bytes: Some(limits.archive_bytes - 1),
                peak_rss_bytes: None,
                cpu_seconds: Some(limits.cpu_seconds + 1.0),
            },
        );
        assert_eq!(violations.len(), 2);
    }
}
