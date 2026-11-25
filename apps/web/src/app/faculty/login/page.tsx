import { Suspense } from 'react';
import { AuthForm } from '@/components/auth-form';

export default function FacultyLoginPage() {
  return <Suspense><AuthForm mode="faculty-login" /></Suspense>;
}
