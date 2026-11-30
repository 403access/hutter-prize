use std::process::ExitCode;

use hp_cli::{help_text, modules_text, selftest_digest, version_text};

fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let command = args.first().map(String::as_str);

    match command {
        None | Some("help" | "--help" | "-h") => {
            print!("{}", help_text());
            ExitCode::SUCCESS
        }
        Some("version" | "--version" | "-V") => {
            println!("{}", version_text());
            ExitCode::SUCCESS
        }
        Some("modules") => {
            print!("{}", modules_text());
            ExitCode::SUCCESS
        }
        Some("selftest") => {
            let digest = selftest_digest();
            println!("selftest ok digest={digest:016x}");
            ExitCode::SUCCESS
        }
        Some(command @ ("compress" | "decompress" | "verify" | "bench")) => {
            eprintln!("hp-cli: `{command}` is not implemented yet (see tasks 06-01 and 06-02)");
            ExitCode::from(3)
        }
        Some(other) => {
            eprintln!("hp-cli: unknown command `{other}`\n");
            eprint!("{}", help_text());
            ExitCode::from(2)
        }
    }
}
