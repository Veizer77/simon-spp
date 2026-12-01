import RekapPageClient from '@/components/RekapPageClient';

export default function AdminRekapPage() {
  return <RekapPageClient apiUrl="/api/admin/rekap" pantauBase="/admin/pantau" />;
}
