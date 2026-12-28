import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/services/useAuth';
import ForgotPasswordForm from '@/components/auth/ForgotPasswordForm';
import { AuthShell } from '@/components/auth/AuthShell';
import { PasswordField } from '@/components/auth/PasswordField';
import { authSchema, type AuthFormData } from '@/schemas/vault';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

type Mode = 'signin' | 'signup';

const Auth = () => {
  const [mode, setMode] = useState<Mode>('signin');
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const isLogin = mode === 'signin';

  const form = useForm<AuthFormData>({
    resolver: zodResolver(authSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (data: AuthFormData) => {
    setIsLoading(true);
    try {
      if (isLogin) {
        await signIn(data.email, data.password);
      } else {
        await signUp(data.email, data.password);
        toast({ title: 'Account created', description: 'Next, set a vault password to encrypt your items.' });
      }
      navigate('/');
    } catch (error: unknown) {
      toast({
        title: isLogin ? 'Couldn’t sign in' : 'Couldn’t create account',
        description: error instanceof Error ? error.message : 'Check your connection and try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isForgotPassword) {
    return (
      <AuthShell>
        <ForgotPasswordForm onBack={() => setIsForgotPassword(false)} />
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <h1 className="text-[1.75rem] font-semibold tracking-[-0.02em]">
        {isLogin ? 'Sign in to your vault' : 'Create your account'}
      </h1>
      <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted-foreground">
        {isLogin
          ? 'Use your account password here. You’ll unlock your items with your vault password next.'
          : 'Your account password signs you in. You’ll set a separate vault password that encrypts your items.'}
      </p>

      <div role="tablist" aria-label="Account" className="mt-8 grid grid-cols-2 rounded-lg bg-secondary p-1">
        {(['signin', 'signup'] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={cn(
              'h-9 rounded-md text-sm font-medium text-muted-foreground transition-colors',
              mode === m && 'bg-card text-foreground shadow-sm'
            )}
          >
            {m === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        ))}
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-6 space-y-5">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input type="email" autoComplete="email" placeholder="you@example.com" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between">
                  <FormLabel>Account password</FormLabel>
                  {isLogin && (
                    <button
                      type="button"
                      onClick={() => setIsForgotPassword(true)}
                      className="rounded text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <FormControl>
                  <PasswordField autoComplete={isLogin ? 'current-password' : 'new-password'} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" className="h-11 w-full text-[0.9375rem]" disabled={isLoading}>
            {isLoading && <Loader2 className="animate-spin" />}
            {isLogin ? 'Sign in' : 'Create account'}
          </Button>
        </form>
      </Form>
    </AuthShell>
  );
};

export default Auth;
