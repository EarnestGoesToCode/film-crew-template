# Start a film with V2

## Create a project

Run this from the local template, after committing any template changes on main.

    ./new-film.sh ../film-03

Choose a new sibling directory for each production. The command refuses an existing destination. It clones committed main, creates two worker branches and worktrees, checks the suite, populates dashboard stats and renders six comparison pairs. It uses no model. A new project has its own Git objects, logs and outputs, plus a local template remote with pushes disabled.

For an existing clone, run ./setup.sh to add missing worktrees. It preserves existing work and branches. Use Git and Node 22 or newer. FFmpeg with H.264 is needed for MP4 delivery. The small review-still helper uses macOS sips.

## Plan the first shot

1. Open the new project and fill in BRIEF.md. Decide the first image, the transition most likely to fail, and the last image. Give the director KICKOFF.txt.
2. Complete T-001 with the agreed lens, camera path and timings. The default production adapter plays The Orrery until this ticket replaces it. Keep benchmark/ independent.
3. Check the first blockout from the real camera, including the hardest move. Review silhouettes at full size before adding texture. Capture the first approved look before starting polish.
4. After each visual merge, compare the same frames and inspect the contact sheet. Export and review the encoded movie before delivery.

## Run the crew

The default director workflow is in AGENTS.md. Use OpenCode and local Ollama with qwen4:35b-a3b. OpenCode has a 131,072-token context budget per worker and automatic compaction. The Ollama server must separately have memory and parallel capacity for two requests. Project setup leaves system settings alone.

Commit a ticket per worker on main with the exact active status and file list. Start each command in its own background job, for example after assigning T-001 and an independent T-002.

    node crew/dispatch.mjs qwen-1 T-001
    node crew/dispatch.mjs qwen-2 T-002

Each dispatcher validates ownership and reserved files before checking the local provider. It retries startup discovery failures only before any work, with a 90-minute total cap by default. Wait for the reports. Review the diff and one representative still per visual ticket, then merge and test one at a time. If a second ticket needs the first ticket's code, wait for the merge before dispatching it.

The optional command node crew/benchmark.mjs measures local Ollama throughput with synthetic prompts. It consumes GPU time. The separate node tools/benchmark.js measures rendering and uses no AI.

The dashboard reads local out/stats.json. Refresh with node crew/stats.mjs --with-tests. A director or its wrapper can supply measured fields in .crew/director.json. Leave unknown usage and costs unset.

## Bring in future renderer fixes

Keep film-specific work in the production repo. When a shared improvement lands on the template's main branch, inspect it from a clean production checkout.

    git fetch template main
    git log --oneline HEAD..template/main
    git diff --stat HEAD...template/main

Cherry-pick the reviewed shared fixes on a branch, or merge template/main after examining the changes. Preserve the production brief, timing, shot, assets and tickets. Check the suite, the calibration reel and a named production comparison before merging. If the template moves, update its fetch path with git remote set-url template followed by the new path. Existing films stay on their current renderer until you choose to upgrade.
