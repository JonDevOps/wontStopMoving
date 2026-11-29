'use client';

import { NewsletterAdmin } from '@/components/newsletter/Newsletter';
import { useUser } from '@/firebase';

export default function AdminNewsletterPage() {
  const { user } = useUser();
  return user ? <NewsletterAdmin user={user} region="us-central1" /> : null;
}
