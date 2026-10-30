import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/components/auth';
export const metadata: Metadata = { title: 'EduLearn — A little progress, every day', description: 'Your space to learn, teach, and grow. EduLearn learning management system.' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><AuthProvider>{children}</AuthProvider></body></html>;
}
