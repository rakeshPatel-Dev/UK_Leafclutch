import { LoadingEditor } from "@/components/shared/page-skeleton"
import { SETTINGS_TABS } from "@/config/settings-fields"

const TABS = SETTINGS_TABS.map((tab) => tab.title)
const FIRST = SETTINGS_TABS[0]

export default function SettingsLoading() {
  return <LoadingEditor title={FIRST.title} description={FIRST.description} tabs={TABS} />
}
