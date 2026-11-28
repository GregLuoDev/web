"use client";

import { useEffect } from "react";
import { Box } from "@mui/material";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchQuestions } from "@/store/questionsSlice";
import { QuestionDetailsDialog } from "@/components/questions/QuestionDetailsDialog";
import { QuestionResults } from "@/components/questions/QuestionResults";

export default function QuestionsPage() {
  const dispatch = useAppDispatch();
  const { search, subject } = useAppSelector((state) => state.questions);

  useEffect(() => {
    void dispatch(fetchQuestions({ search, subject }));
  }, [dispatch, search, subject]);

  return (
    <Box className="questions-page">
      <QuestionResults />
      <QuestionDetailsDialog />
    </Box>
  );
}
