import { LoadingCollection } from "@/components/shared/page-skeleton"

export default function ServicesLoading() {
  return (
    <LoadingCollection
      title="Services"
      description="Services and the categories they are grouped under."
      views={["Services", "Categories"]}
    />
  )
}
