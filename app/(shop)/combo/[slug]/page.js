import { redirect } from 'next/navigation';

export default async function ComboProductRedirectPage({ params }) {
  const { slug } = await params;
  redirect(`/product/${slug}`);
}
