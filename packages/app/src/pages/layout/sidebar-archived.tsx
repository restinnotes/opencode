import { Spinner } from "@opencode-ai/ui/spinner"
import { showToast } from "@opencode-ai/ui/toast"
import { Tooltip } from "@opencode-ai/ui/tooltip"
import { base64Encode } from "@opencode-ai/util/encode"
import { type Session } from "@opencode-ai/sdk/v2/client"
import { createMemo, createResource, For, Show, type Accessor, type JSX } from "solid-js"
import { useGlobalSDK } from "@/context/global-sdk"
import { useLanguage } from "@/context/language"
import { SessionItem, type SessionItemProps } from "./sidebar-items"

export const ArchivedTile = (props: {
  mobile?: boolean
  selected: Accessor<boolean>
  onClick: () => void
}): JSX.Element => {
  const language = useLanguage()
  const placement = () => (props.mobile ? "bottom" : "right")
  return (
    <Tooltip placement={placement()} value={language.t("sidebar.project.archivedSessions")}>
      <button
        type="button"
        data-action="archived-sessions"
        aria-label={language.t("sidebar.project.archivedSessions")}
        classList={{
          "flex items-center justify-center size-10 p-1 rounded-lg overflow-hidden transition-colors": true,
          "bg-transparent border-2 border-icon-strong-base hover:bg-surface-base-hover": props.selected(),
          "bg-transparent border border-transparent hover:bg-surface-base-hover hover:border-border-weak-base":
            !props.selected(),
        }}
        onClick={props.onClick}
      >
        <div class="size-8 rounded flex items-center justify-center bg-surface-base text-text-strong">
          <span class="text-14-medium">A</span>
        </div>
      </button>
    </Tooltip>
  )
}

export const ArchivedPanel = (props: {
  open: Accessor<boolean>
  mobile?: boolean
  sessionProps: Omit<SessionItemProps, "session" | "list" | "slug" | "children" | "mobile" | "dense" | "popover">
}): JSX.Element => {
  const sdk = useGlobalSDK()
  const language = useLanguage()
  const [list, { mutate }] = createResource(
    () => (props.open() ? true : false),
    async (open) => {
      if (!open) return [] as Session[]
      return sdk.client.experimental.session.list({ roots: true, limit: 200, archived: true })
        .then((x) => (x.data ?? []).filter((s) => !!s.time?.archived))
        .catch(() => [])
    },
  )
  const children = createMemo(() => new Map<string, string[]>())
  const sessions = createMemo(() => list() ?? [])

  return (
    <div class="flex-1 min-h-0 flex flex-col">
      <div class="shrink-0 pl-1 py-1">
        <div class="flex items-start justify-between gap-2 py-2 pl-2 pr-0">
          <div class="flex flex-col min-w-0">
            <div class="text-14-medium text-text-strong truncate">{language.t("sidebar.project.archivedSessions")}</div>
          </div>
        </div>
      </div>

      <div class="flex-1 min-h-0 flex flex-col">
        <div class="flex-1 min-h-0 overflow-y-auto no-scrollbar py-2">
          <Show when={list.loading} fallback={<For each={sessions()}>{(session) => (
            <SessionItem
              {...props.sessionProps}
              archiveSession={async (s) => {
                const ok = await props.sessionProps.archiveSession(s)
                if (!ok) return false
                mutate((prev) => prev?.filter((x) => x.id !== s.id))
                showToast({
                  title: "[debug] archived list",
                  description: `removed restored session ${s.id} from archived panel`,
                })
                return true
              }}
              session={session}
              list={sessions()}
              slug={base64Encode(session.directory)}
              children={children()}
              mobile={props.mobile}
              popover={false}
            />
          )}</For>}>
            <div class="px-4 py-3 text-text-weak flex items-center gap-2">
              <Spinner class="size-4" />
              <span class="text-12-regular">{language.t("common.loading")}</span>
            </div>
          </Show>
          <Show when={!list.loading && sessions().length === 0}>
            <div class="px-4 py-3 text-12-regular text-text-weak">—</div>
          </Show>
        </div>
      </div>
    </div>
  )
}
