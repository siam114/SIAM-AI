# Repository Guidelines

## Auto-Commit and Push on Changes
- Whenever you complete code or file changes in this workspace, stage the changes (`git add -A`), commit with a concise descriptive message, and push to `origin` (`git push` on the current branch).
- Before committing, check `git status` to ensure no secrets or environment files (such as `.env`, credentials, or API keys) are staged.
- Note that `.git/hooks/post-commit` also attempts to push automatically on commit; if a commit runs in an environment without network access, explicitly run `git push` with network access afterward and verify the push succeeded.
