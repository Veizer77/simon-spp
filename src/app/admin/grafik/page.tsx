import GrafikPageClient from '@/components/GrafikPageClient';

export default function AdminGrafikPage() {
  return <GrafikPageClient apiUrl="/api/admin/pantau" pantauBase="/admin/pantau" />;
}
