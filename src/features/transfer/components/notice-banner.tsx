import { CircleAlert } from 'lucide-react'
import type { Notice } from '../messages'

export function NoticeBanner({ notice }: { notice: Notice }) {
  return (
    <div
      role="alert"
      className="rise flex flex-wrap items-start gap-3 rounded-2xl bg-black/25 px-5 py-4 text-[15px] leading-[1.55]"
    >
      <CircleAlert aria-hidden="true" className="mt-0.5 size-5 flex-none" />
      <p className="m-0 min-w-0 flex-1 basis-[260px]">{notice.message}</p>
      {notice.action && (
        <a
          href={notice.action.href}
          className="font-semibold underline decoration-2 underline-offset-4"
          target="_blank"
          rel="noreferrer"
        >
          {notice.action.label}
        </a>
      )}
    </div>
  )
}
