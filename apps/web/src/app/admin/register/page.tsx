import { Suspense } from 'react';
import { AuthForm } from '@/components/auth-form';

export default function AdminRegisterPage() {
  return <Suspense><AuthForm mode="admin-register" /></Suspense>;
}
