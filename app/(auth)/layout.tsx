import Link from "next/link";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AutoAwesome from "@mui/icons-material/AutoAwesome";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        bgcolor: "background.default",
        p: 2,
      }}
    >
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 3 }}>
        <AutoAwesome color="primary" />
        <Typography
          variant="h5"
          fontWeight={700}
          component={Link}
          href="/"
          sx={{ color: "text.primary", textDecoration: "none" }}
        >
          FinSight
        </Typography>
      </Stack>
      {children}
    </Box>
  );
}
