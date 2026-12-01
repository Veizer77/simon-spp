import React from 'react';
import { redirect } from 'next/navigation';
import AppShell from '@/components/AppShell';
import { getServerSession } from '@/lib/auth';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();
  if (!session.authenticated || session.role !== 'ADMIN') {
    redirect('/login?next=/admin/kelola');
  }
  return <AppShell initialPeran="ADMIN">{children}</AppShell>;
}
