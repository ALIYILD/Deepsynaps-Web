# DeepSynaps website: security

## Threat model and limits

- Everything shipped to the browser is public. Keys and secrets stay on the server.
- Treat form input, URLs and third-party responses as untrusted: validate on the server, escape on output.
- Do not log personal details from forms.
