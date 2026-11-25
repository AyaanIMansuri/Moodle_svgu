import { Suspense } from 'react';
import { AuthForm } from '@/components/auth-form';

export default function FacultyPage() {
  return <Suspense><AuthForm mode="faculty-login" /></Suspense>;
}
