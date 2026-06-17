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
import { signInAction } from "../actions";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(signInAction, {});

  return (
    <Card sx={{ width: "100%", maxWidth: 420 }}>
      <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
        <Typography variant="h5" fontWeight={700} gutterBottom>
          Welcome back
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Log in to your FinSight account.
        </Typography>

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
            <TextField
              name="password"
              type="password"
              label="Password"
              autoComplete="current-password"
              required
            />
            <Button type="submit" variant="contained" size="large" disabled={pending}>
              {pending ? "Signing in..." : "Log in"}
            </Button>
          </Stack>
        </form>

        <Stack
          direction="row"
          justifyContent="space-between"
          sx={{ mt: 2.5 }}
        >
          <Typography variant="body2" component={Link} href="/forgot-password">
            Forgot password?
          </Typography>
          <Typography variant="body2" component={Link} href="/signup">
            Create account
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}
