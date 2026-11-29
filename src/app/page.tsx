"use client";

import { Box } from "@mui/material";
import { QuestionDetailsDialog } from "@/components/questions/QuestionDetailsDialog";
import { QuestionResults } from "@/components/questions/QuestionResults";

export default function QuestionsPage() {
  return (
    <Box className="questions-page">
      <QuestionResults />
      <QuestionDetailsDialog />
    </Box>
  );
}
