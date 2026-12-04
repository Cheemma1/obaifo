"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Button, Card, ErrorBox, Loading, Notice, PageTitle, Textarea } from "@/components/ui";
import { WorkStatusBadge } from "@/components/work-status";
import { dateTime, num, SITE_URL, THEME_LABELS } from "@/lib/format";
import { useApproveWork, useRejectWork, useWork } from "@/lib/queries";

/**
 * Read a tale in full before it goes live. Ọbaifo only publishes ifo told in
 * Igbo, so an admin approves each one, or sends it back with a note saying
 * what to change.
 */
export default function ReviewTalePage() {
  const { id } = useParams<{ id: string }>();
  const { data: work, error, isLoading } = useWork(id);
  const approve = useApproveWork();
  const reject = useRejectWork();
  const [note, setNote] = useState("");

  if (error) return <ErrorBox error={error} />;
  if (isLoading || !work) return <Loading rows={8} />;

  const pending = work.status === "pending";
  const busy = approve.isPending || reject.isPending;

  return (
    <>
      <Link href="/tales" className="text-sm font-semibold underline decoration-char/40 hover:decoration-char">
        ← All tales
      </Link>
      <div className="mt-3">
        <PageTitle title="Review tale">
          Read the tale and check it is told in Igbo. Approving puts it live in the library; sending it back returns it to the storyteller with your note.
        </PageTitle>
      </div>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <article className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <WorkStatusBadge status={work.status} />
            <span className="text-xs text-char-soft">
              {THEME_LABELS[work.theme]} · {work.chapters.length === 1 ? "1 chapter" : `${work.chapters.length} chapters`} · {num(work.wordCount)} words
            </span>
          </div>
          <h2 lang="ig" className="mt-3 font-tale text-3xl font-semibold leading-tight">
            {work.title}
          </h2>
          <p className="mt-1 text-sm text-char-soft">
            by {work.author ? <Link href={`/users/${work.author.id}`} className="underline">{work.author.name}</Link> : "an unknown storyteller"}
            {work.submittedAt && <> · sent for review {dateTime(work.submittedAt)}</>}
          </p>

          <section className="mt-6 border-t-4 border-char pt-4">
            <h3 className="text-xs font-bold tracking-wide text-char-soft uppercase">Synopsis</h3>
            <p lang="ig" className="mt-2 max-w-[70ch] font-tale text-base leading-relaxed whitespace-pre-line">
              {work.synopsis}
            </p>
          </section>

          {work.chapters.map((c) => (
            <section key={c.position} className="mt-8 border-t-2 border-rule pt-4">
              <h3 lang="ig" className="font-tale text-xl font-semibold">
                {work.chapters.length > 1 && <span className="mr-2 text-char-soft tabular-nums">{c.position + 1}.</span>}
                {c.title}
              </h3>
              <p className="text-xs text-char-soft">{num(c.words)} words</p>
              <div lang="ig" className="mt-3 max-w-[70ch] font-tale text-base leading-relaxed whitespace-pre-line">
                {c.body}
              </div>
            </section>
          ))}
        </article>

        <aside className="xl:sticky xl:top-8 xl:self-start">
          <Card title="Decision">
            {pending ? (
              <div className="mt-4 space-y-5">
                {(approve.error || reject.error) && <ErrorBox error={approve.error ?? reject.error} />}
                <div>
                  <Button className="w-full" disabled={busy} onClick={() => approve.mutate(work.id)}>
                    {approve.isPending ? "Approving…" : "Approve and publish"}
                  </Button>
                  <p className="mt-1.5 text-xs text-char-soft">It goes live in the library straight away.</p>
                </div>
                <form
                  className="border-t-2 border-rule pt-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    reject.mutate({ id: work.id, note: note.trim() }, { onSuccess: () => setNote("") });
                  }}
                >
                  <label className="block text-sm font-semibold">
                    Send back to the storyteller
                    <span className="block font-normal text-char-soft">Say what to change. They see this note in their studio.</span>
                    <Textarea
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      required
                      maxLength={1000}
                      rows={4}
                      placeholder="e.g. Most of the tale is in English. Please tell it in Igbo and send it again."
                      className="mt-1.5 w-full"
                    />
                  </label>
                  <Button type="submit" variant="outline" className="mt-2 w-full" disabled={busy || !note.trim()}>
                    {reject.isPending ? "Sending back…" : "Send back"}
                  </Button>
                </form>
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-sm">
                {work.status === "published" && (
                  <Notice tone="live">
                    Published.{" "}
                    <a href={`${SITE_URL}/stories/${work.slug}`} target="_blank" rel="noreferrer" className="font-semibold underline">
                      Open it on the site
                    </a>
                  </Notice>
                )}
                {work.status === "rejected" && (
                  <Notice tone="earth">
                    Sent back{work.reviewedAt && <> {dateTime(work.reviewedAt)}</>}. The storyteller can change it and send it again.
                    {work.reviewNote && <span className="mt-2 block whitespace-pre-line text-char">Your note: {work.reviewNote}</span>}
                  </Notice>
                )}
                {work.status === "draft" && <Notice>A draft. The storyteller hasn&apos;t sent it for review.</Notice>}
              </div>
            )}
          </Card>
        </aside>
      </div>
    </>
  );
}
