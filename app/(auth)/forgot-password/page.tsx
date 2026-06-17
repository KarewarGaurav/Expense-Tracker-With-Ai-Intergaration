"use client";

import { useActionState } from "react";
import Link from "next/link";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Alert from "@mui/material/Alert";
import { forgotPasswordAction } from "../actions";

export default function ForgotPasswordPage() {
  const [state, formAction, pending] = useActionState(forgotPasswordAction, {});
  const success = state.data === null && !state.error;

  return (
    <Card sx={{ width: "100%", maxWidth: 420 }}>
      <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
        <Typography variant="h5" fontWeight={700} gutterBottom>
          Reset password
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Enter your email and we&apos;ll send you a reset link.
        </Typography>

        {success ? (
          <Alert severity="success">
            If an account exists, a reset link is on its way.
          </Alert>
        ) : (
          <form action={formAction}>
            <Stack spacing={2}>
              {state.error && <Alert severity="error">{state.error}</Alert>}
              <TextField
                name="email"
                type="email"
                label="Email"
                autoComplete="email"
                required
              />
              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={pending}
              >
                {pending ? "Sending..." : "Send reset link"}
              </Button>
            </Stack>
          </form>
        )}

        <Typography variant="body2" sx={{ mt: 2.5 }} component={Link} href="/login">
          Back to login
        </Typography>
      </CardContent>
    </Card>
  );
}
