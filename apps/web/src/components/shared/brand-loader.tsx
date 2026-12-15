import Image from "next/image"
import { APP_NAME } from "@/lib/app-identity"

export function BrandLoader() {
  return <div className="brand-loader" role="status" aria-busy="true">
    <div className="brand-loader-mark" aria-hidden="true">
      <Image src="/brand/company-logo.webp" width={92} height={92} alt="" priority unoptimized />
    </div>
    <strong className="brand-loader-name">{APP_NAME}</strong>
    <span className="brand-loader-track" aria-hidden="true"><i /></span>
    <span className="sr-only">جارٍ تحميل النظام</span>
  </div>
}
