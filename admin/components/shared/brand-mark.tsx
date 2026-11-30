import Image from "next/image"

export function BrandMark({ className }: { className?: string }) {
  return <Image src="/brand/emblem.png" alt="" width={256} height={256} className={className} />
}
