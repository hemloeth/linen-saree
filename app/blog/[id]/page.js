import { cache } from "react";
import { pageSeo, site } from "@/lib/site";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { apiRequest } from "@/lib/api/client";

// Older posts contain HTML. Render text and paragraph breaks without injecting markup.
function paragraphs(value) {
  return String(value || "").replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>|<\/(p|div|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&").split(/\n+/).map(s => s.trim()).filter(Boolean);
}

const load = cache(async id => {
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  let blog;
  try {
    ({ blog } = await apiRequest("/api/blog/" + id));
  } catch (error) {
    if (error.status === 404) notFound();
    throw error;
  }
  if (blog?._id !== id.toLowerCase()) notFound();
  return blog;
});

export async function generateMetadata({ params }) {
  const item = await load((await params).id);
  return pageSeo("/blog/" + item._id, item.title, paragraphs(item.description).join(" ").slice(0, 160) || site.description, item.image || site.logo);
}

export default async function JournalEntry({ params }) {
  const blog = await load((await params).id);
  return <>
    <Header />
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10 lg:py-16">
      <Link href="/blog" className="text-sm underline underline-offset-4">Back to the journal</Link>
      <article>
        <h1 className="my-7 font-display text-3xl text-pine-950 md:text-5xl">{blog.title}</h1>
        {blog.image && <Image src={blog.image} alt={blog.title} width={960} height={600}
          className="mb-8 h-auto w-full rounded-lg" sizes="(max-width: 768px) 100vw, 768px" />}
        {paragraphs(blog.description).map((text, i) => <p key={i} className="mb-5 break-words leading-8">{text}</p>)}
      </article>
    </main>
    <Footer />
  </>;
}
