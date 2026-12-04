import { LoadingForm, LoadingHeader, LoadingPage } from "@/components/shared/page-skeleton"

export default function ProjectEditorLoading() {
  return (
    <LoadingPage label="Loading project…">
      <LoadingHeader
        title="Project"
        description="Edit the project brief, service category and media."
        meta={false}
      />
      <LoadingForm groups={3} className="mt-6" />
    </LoadingPage>
  )
}
