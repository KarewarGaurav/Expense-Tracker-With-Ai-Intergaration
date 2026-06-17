import Link from "next/link";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Grid from "@mui/material/Grid2";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import AutoAwesome from "@mui/icons-material/AutoAwesome";
import ReceiptLong from "@mui/icons-material/ReceiptLong";
import Insights from "@mui/icons-material/Insights";
import Chat from "@mui/icons-material/Chat";

const FEATURES = [
  {
    icon: ReceiptLong,
    title: "AI Receipt Extraction",
    desc: "Upload any bill, invoice or UPI screenshot. Gemini Vision extracts amount, merchant, date and category automatically.",
  },
  {
    icon: AutoAwesome,
    title: "Smart Categorization",
    desc: "Every transaction is classified intelligently — Swiggy to Food, Uber to Travel — with full manual override.",
  },
  {
    icon: Insights,
    title: "Spending Insights",
    desc: "Month-over-month trends, top merchants and dynamic AI insights that explain where your money goes.",
  },
  {
    icon: Chat,
    title: "Financial Assistant",
    desc: "Ask questions in plain English. Get accurate answers grounded in your real transaction data.",
  },
];

export default function LandingPage() {
  return (
    <Box>
      <Box
        component="header"
        sx={{
          borderBottom: "1px solid",
          borderColor: "divider",
          bgcolor: "background.paper",
        }}
      >
        <Container maxWidth="lg">
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{ py: 2 }}
          >
            <Stack direction="row" spacing={1} alignItems="center">
              <AutoAwesome color="primary" />
              <Typography variant="h6" fontWeight={700}>
                FinSight
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1.5}>
              <Button component={Link} href="/login">
                Log in
              </Button>
              <Button component={Link} href="/signup" variant="contained">
                Get started
              </Button>
            </Stack>
          </Stack>
        </Container>
      </Box>

      <Container maxWidth="md" sx={{ textAlign: "center", py: { xs: 8, md: 12 } }}>
        <Typography
          variant="h3"
          fontWeight={800}
          sx={{ fontSize: { xs: "2rem", md: "3rem" }, mb: 2 }}
        >
          Expense tracking that fills itself in.
        </Typography>
        <Typography variant="h6" color="text.secondary" fontWeight={400} sx={{ mb: 4 }}>
          Stop typing receipts. Upload an image and let AI extract, categorize and
          analyze your spending — then just ask it questions.
        </Typography>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} justifyContent="center">
          <Button component={Link} href="/signup" variant="contained" size="large">
            Start for free
          </Button>
          <Button component={Link} href="/login" variant="outlined" size="large">
            I have an account
          </Button>
        </Stack>
      </Container>

      <Container maxWidth="lg" sx={{ pb: 12 }}>
        <Grid container spacing={3}>
          {FEATURES.map((f) => (
            <Grid key={f.title} size={{ xs: 12, sm: 6, md: 3 }}>
              <Card sx={{ height: "100%" }}>
                <CardContent>
                  <f.icon color="primary" sx={{ fontSize: 32, mb: 1.5 }} />
                  <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                    {f.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {f.desc}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}
