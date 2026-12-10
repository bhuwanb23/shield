//! SHIELD backend — Phase 0 stub.
//!
//! Phase 2 (docs/03) replaces this with the Axum/Tokio server and the
//! three API routes. Until then this std-only HTTP stub exists solely so
//! `docker compose up` and the `/health` check are verifiable in Phase 0.

use std::io::{BufRead, BufReader, Write};
use std::net::TcpListener;

const HEALTH_JSON: &str = r#"{"status":"ok","version":"1.0.0","phase":"0-stub"}"#;

fn respond(writer: &mut impl Write) {
    let response = format!(
        "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
        HEALTH_JSON.len(),
        HEALTH_JSON
    );
    let _ = writer.write_all(response.as_bytes());
    let _ = writer.flush();
}

fn main() {
    let port = std::env::var("PORT").unwrap_or_else(|_| "8080".to_string());
    let addr = format!("0.0.0.0:{port}");
    let listener = TcpListener::bind(&addr).expect("bind backend port");
    eprintln!("shield-backend (phase 0 stub) listening on {addr}");

    for stream in listener.incoming() {
        let Ok(mut stream) = stream else { continue };
        let mut reader = BufReader::new(stream.try_clone().expect("clone stream"));
        let mut request_line = String::new();
        let _ = reader.read_line(&mut request_line);
        // Drain headers (not needed for the stub).
        loop {
            let mut line = String::new();
            match reader.read_line(&mut line) {
                Ok(0) | Ok(_) if line.trim().is_empty() => break,
                Ok(_) => continue,
                Err(_) => break,
            }
        }
        if request_line.contains("GET /health") || request_line.contains("GET /ready") {
            respond(&mut stream);
        } else {
            let body = r#"{"error":"not found — API routes land in Phase 2"}"#;
            let response = format!(
                "HTTP/1.1 404 Not Found\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
                body.len(),
                body
            );
            let _ = stream.write_all(response.as_bytes());
        }
    }
}
