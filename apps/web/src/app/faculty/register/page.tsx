import { Suspense } from 'react';
import { AuthForm } from '@/components/auth-form';

export default function FacultyRegisterPage() {
  return <Suspense><AuthForm mode="faculty-register" /></Suspense>;
}
