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
import { signUpAction } from "../actions";

export default function SignUpPage() {
  const [state, formAction, pending] = useActionState(signUpAction, {});
  const success = state.data === null && !state.error;

  return (
    <Card sx={{ width: "100%", maxWidth: 420 }}>
      <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
        <Typography variant="h5" fontWeight={700} gutterBottom>
          Create your account
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Start tracking expenses with AI in minutes.
        </Typography>

        {success ? (
          <Alert severity="success">
            Check your inbox to confirm your email, then log in.
          </Alert>
        ) : (
          <form action={formAction}>
            <Stack spacing={2}>
              {state.error && <Alert severity="error">{state.error}</Alert>}
              <TextField name="fullName" label="Full name" autoComplete="name" />
              <TextField
                name="email"
                type="email"
                label="Email"
                autoComplete="email"
                required
              />
              <TextField
                name="password"
                type="password"
                label="Password"
                autoComplete="new-password"
                helperText="At least 6 characters"
                required
              />
              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={pending}
              >
                {pending ? "Creating account..." : "Sign up"}
              </Button>
            </Stack>
          </form>
        )}

        <Typography variant="body2" sx={{ mt: 2.5 }}>
          Already have an account?{" "}
          <Typography component={Link} href="/login" variant="body2" color="primary">
            Log in
          </Typography>
        </Typography>
      </CardContent>
    </Card>
  );
}
