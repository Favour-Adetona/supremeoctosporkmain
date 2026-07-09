"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { createClient } from "@/lib/supabase/client";
import { Store, ArrowLeft, Lock, CheckCircle } from "lucide-react";
import { InteractiveBackground } from "@/components/ui/interactive-background";
import { Suspense } from "react";

// Client component that contains all the logic
function ResetPasswordContent() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const router = useRouter();
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const [linkError, setLinkError] = useState<string | null>(null);

  useEffect(() => {
    const error = searchParams?.get("error");
    const description = searchParams?.get("error_description");

    if (error) {
      const decoded = description ? decodeURIComponent(description) : "Invalid or expired link";
      setLinkError(decoded);
      toast({
        variant: "destructive",
        title: "Invalid or expired link",
        description: decoded,
      });
      return;
    }

    const checkSession = async () => {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({
          variant: "destructive",
          title: "Invalid or expired link",
          description: "Please request a new password reset link",
        });
        router.push("/forgot-password");
      }
    };

    checkSession();
  }, [router, toast, searchParams]);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast({
        variant: "destructive",
        title: "Passwords don't match",
        description: "Please make sure your passwords match",
      });
      return;
    }
    if (password.length < 6) {
      toast({
        variant: "destructive",
        title: "Password too short",
        description: "Password must be at least 6 characters",
      });
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: password });
      if (error) throw error;

      setIsSuccess(true);
      toast({
        title: "Password updated!",
        description: "Your password has been successfully reset",
      });

      setTimeout(() => router.push("/"), 2000);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to update password",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      <InteractiveBackground />
      <div className="absolute inset-0 bg-gradient-to-br from-cyan-50 via-blue-50 to-orange-50 dark:from-gray-900 dark:via-cyan-900 dark:to-orange-900 animate-gradient-xy"></div>

      <div className="w-full max-w-md relative z-10 p-4">
        <Card className="border-0 shadow-2xl bg-white/90 backdrop-blur-md dark:bg-gray-800/90 hover:shadow-3xl transition-all duration-300">
          <CardHeader className="space-y-4 text-center pb-8">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500 to-orange-600 flex items-center justify-center shadow-lg hover:scale-110 transition-transform duration-300">
              <Store className="w-8 h-8 text-white" />
            </div>
            <div className="space-y-2">
              <CardTitle className="text-2xl font-bold bg-gradient-to-r from-cyan-600 to-orange-600 bg-clip-text text-transparent">
                Set New Password
              </CardTitle>
              <CardDescription className="text-base">
                {isSuccess ? "Your password has been updated" : "Enter your new password below"}
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent>
            {isSuccess ? (
              <div className="text-center space-y-4">
                <div className="mx-auto w-16 h-16 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                  <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
                </div>
                <p className="text-sm text-muted-foreground">
                  Your password has been successfully updated. Redirecting to login...
                </p>
              </div>
            ) : linkError ? (
              <div className="text-center space-y-4">
                <p className="text-sm text-destructive">{linkError}</p>
                <div className="flex items-center justify-center gap-2">
                  <Link href="/forgot-password" className="text-sm text-cyan-600 hover:underline">
                    Request a new password reset link
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleUpdatePassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-medium">New Password</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter new password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 rounded-xl border-0 bg-muted/50 focus:bg-white transition-colors"
                    required
                    minLength={6}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword" className="text-sm font-medium">Confirm Password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="h-11 rounded-xl border-0 bg-muted/50 focus:bg-white transition-colors"
                    required
                    minLength={6}
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-gradient-to-r from-cyan-500 to-orange-600 hover:from-cyan-600 hover:to-orange-700 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Updating...
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Lock className="w-4 h-4" />
                      Update Password
                    </div>
                  )}
                </Button>
              </form>
            )}
          </CardContent>

          <CardFooter className="pt-6">
            <div className="w-full">
              <Link
                href="/"
                className="flex items-center justify-center gap-2 text-sm text-cyan-600 hover:text-cyan-700 dark:text-cyan-400 dark:hover:text-cyan-300 hover:underline transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to login
              </Link>
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

// This is the actual page component (important!)
export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        Loading...
      </div>
    }>
      <ResetPasswordContent />
    </Suspense>
  );
}