use std::process::ExitCode;

fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().skip(1).collect();
    match hp_cli::commands::run(&args) {
        Ok(code) => ExitCode::from(code),
        Err(error) => {
            eprintln!("hp-cli: {error}");
            ExitCode::from(1)
        }
    }
}
