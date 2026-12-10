import { LoadingForm, LoadingHeader, LoadingPage } from "@/components/shared/page-skeleton"

export default function ServiceEditorLoading() {
  return (
    <LoadingPage label="Loading service…">
      <LoadingHeader
        title="Service"
        description="Edit the service name, description, category and icon."
        meta={false}
      />
      <LoadingForm groups={2} className="mt-6" />
    </LoadingPage>
  )
}
