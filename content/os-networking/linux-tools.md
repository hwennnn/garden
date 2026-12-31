---
title: Linux Tools
tags: [os-networking]
date: 2026-10-26
description: "The everyday commands for looking at logs, processes, files, disks and the network on a Linux machine."
---

A handful of commands answer most questions about a Linux machine: what is running, what it is doing, where the disk went, and why it can't reach the network.

## Slicing logs and text

Small tools chained with pipes go a long way. Each one does one job and passes its output to the next.

```bash
grep -c ERROR app.log                       # how many error lines? -> 3
grep ERROR app.log | cut -d' ' -f3- \
  | sort | uniq -c | sort -rn               # which errors, most common first
#   2 db timeout
#   1 disk full
awk -F, 'NR>1 && $4>100 {s+=$3} END {print s}' orders.csv   # sum column 3 where column 4 > 100
```

`sort | uniq -c | sort -rn` is the classic "count and rank" pattern. `tail -f app.log` follows a file as it grows, and `tee` writes output to a file and the screen at once.

## Processes

| Question | Command |
|---|---|
| What is running? | `ps aux`, `top`, `pgrep nginx` |
| Stop it politely, then forcefully | `kill -TERM <pid>`, then `kill -9 <pid>` |
| Run it at lower priority | `nice -n 10 ./job` |
| Pin it to CPU core 2 | `taskset -c 2 ./job` |
| Which files and sockets does it hold? | `lsof -p <pid>` |
| Which system calls is it making? | `strace -c -p <pid>` |

Try `TERM` first: it lets the program clean up. `-9` (`SIGKILL`) can't be caught, so the program gets no chance to flush or close anything.

## Files, disks and permissions

- `du -sh *` shows what takes space in a folder; `df -h` shows free space per disk.
- `find . -mtime -1` lists files changed in the last day; `find . -size +100M` finds big ones.
- `xargs` turns a list of names into arguments: `find . -name '*.log' -print0 | xargs -0 rm` (using `-print0` and `-0` handles spaces in filenames).

Permissions read as three groups of read, write and execute bits for owner, group and others. `-rwxr-x---` means owner `rwx` (7), group `r-x` (5), others nothing (0), so `chmod 750`. On a directory, the execute bit means you may enter it and look up names inside.

> [!important]
> Disk full but `du` can't find the files? A process still holds a deleted file open, so its space isn't freed. Find it with `lsof | grep deleted`, then restart that process.

## Network

| Question | Command |
|---|---|
| Which ports are open, and by whom? | `ss -tulpn` |
| Can I reach the host? | `ping host`, `traceroute host` |
| What does the HTTP exchange look like? | `curl -v https://host` |
| What packets are actually on the wire? | `tcpdump -i eth0 udp port 53` |
| Copy files to another machine | `scp`, or `rsync -avz` for repeat syncs |
| Reach a remote port through SSH | `ssh -L 8080:localhost:80 host` |

## Quick health checks

`vmstat 1` prints CPU, memory and swap activity every second. `iostat` shows disk load, `free -m` shows memory, and `perf stat ./job` counts CPU cycles and cache misses for one run.

## Shell scripting basics

- `>` overwrites a file, `>>` appends, and `2>&1` sends errors to the same place as normal output.
- `$?` holds the exit status of the last command; `0` means success.
- Start scripts with `set -euo pipefail` so they stop on the first error, an unset variable, or a failed step inside a pipe.
- File tests in `[ ]`: `-f` regular file, `-d` directory, `-e` exists, `-s` not empty, `a -nt b` a is newer than b.

## Sources

- [GNU Coreutils manual](https://www.gnu.org/software/coreutils/manual/coreutils.html)
- [ss(8)](https://man7.org/linux/man-pages/man8/ss.8.html)
- [lsof(8)](https://man7.org/linux/man-pages/man8/lsof.8.html)
- [Bash reference manual: The Set builtin](https://www.gnu.org/software/bash/manual/html_node/The-Set-Builtin.html)
