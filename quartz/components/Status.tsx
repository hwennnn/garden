import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { classNames } from "../util/lang"

const LABELS: Record<string, string> = {
  draft: "Draft",
  approved: "Approved",
  "needs-changes": "Needs changes",
}

const Status: QuartzComponent = ({ fileData, displayClass }: QuartzComponentProps) => {
  const raw = fileData.frontmatter?.status
  if (typeof raw !== "string") return null
  const key = raw.trim().toLowerCase()
  const label = LABELS[key]
  if (!label) return null
  return (
    <p class={classNames(displayClass, "page-status")} data-status={key}>
      <span class="page-status-badge">{label}</span>
    </p>
  )
}

Status.css = `
.page-status {
  margin: 0.35rem 0 0.15rem 0;
}

.page-status-badge {
  display: inline-block;
  font-size: 0.72rem;
  font-weight: 650;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  line-height: 1.2;
  padding: 0.18rem 0.55rem;
  border-radius: 999px;
  border: 1px solid var(--lightgray);
}

.page-status[data-status="draft"] .page-status-badge {
  color: #7a4e00;
  background: #fff4d6;
  border-color: #e6c36a;
}

.page-status[data-status="approved"] .page-status-badge {
  color: #0d5c2e;
  background: #e5f6ea;
  border-color: #8dcea8;
}

.page-status[data-status="needs-changes"] .page-status-badge {
  color: #8a1c1c;
  background: #fde8e8;
  border-color: #e7a3a3;
}

:root[saved-theme="dark"] .page-status[data-status="draft"] .page-status-badge {
  color: #f3d48a;
  background: #3a2e12;
  border-color: #8a6a2a;
}

:root[saved-theme="dark"] .page-status[data-status="approved"] .page-status-badge {
  color: #b7ebc8;
  background: #143222;
  border-color: #2f6b45;
}

:root[saved-theme="dark"] .page-status[data-status="needs-changes"] .page-status-badge {
  color: #f5b4b4;
  background: #3a1616;
  border-color: #8a3a3a;
}
`

export default (() => Status) satisfies QuartzComponentConstructor
