import React from 'react';
import AppShell from '@/components/AppShell';
export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell initialPeran="USER">{children}</AppShell>;
}
