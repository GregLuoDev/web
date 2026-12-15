"use client";

import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  Typography,
} from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { deleteQuestionById } from "@/store/questionsSlice";
import type { CorrectAnswer, Question } from "@/types/question";
import { QuestionValue } from "@/components/questions/QuestionValue";

interface AnswerOption {
  key: CorrectAnswer;
  text: string;
}

const answerKeys: CorrectAnswer[] = ["A", "B", "C", "D", "E"];

function shuffle<T>(items: T[]): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ];
  }
  return shuffled;
}

function getShuffledAnswers(question: Question): AnswerOption[] {
  return shuffle(
    answerKeys
      .map((key) => ({ key, text: question[`answer${key}`] }))
      .filter((answer) => answer.text.trim().length > 0),
  );
}

export default function TestPage() {
  const { items, status, error } = useAppSelector((state) => state.questions);
  if (status === "loading") {
    return (
      <Box
        className="editor-loading"
        role="status"
        aria-label="Loading questions"
      >
        <CircularProgress size={28} />
        <Typography sx={{ mt: 2 }}>Loading questions...</Typography>
      </Box>
    );
  }

  if (status === "failed") {
    return (
      <Box className="editor-page">
        <Typography component="h1">Test</Typography>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  return <QuizSession items={items} />;
}

function QuizSession({ items }: { items: Question[] }) {
  const dispatch = useAppDispatch();
  const [questions, setQuestions] = useState(() => shuffle(items));
  const [answersByQuestion] = useState(
    () =>
      new Map<number, AnswerOption[]>(
        questions.map((question): [number, AnswerOption[]] => [
          question.id,
          getShuffledAnswers(question),
        ]),
      ),
  );
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [noteVisible, setNoteVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const question = questions[questionIndex];
  const answers = question ? (answersByQuestion.get(question.id) ?? []) : [];
  const selectedAnswer =
    selectedIndex === null ? undefined : answers[selectedIndex];
  const isCorrect = selectedAnswer?.key === question?.correctAnswer;

  const goToNextQuestion = () => {
    setQuestionIndex((current) => (current + 1) % questions.length);
    setSelectedIndex(null);
    setSubmitted(false);
    setNoteVisible(false);
  };

  const goToPreviousQuestion = () => {
    setQuestionIndex(
      (current) => (current - 1 + questions.length) % questions.length,
    );
    setSelectedIndex(null);
    setSubmitted(false);
    setNoteVisible(false);
  };

  const deleteCurrentQuestion = async () => {
    if (!question || !window.confirm("Delete this question permanently?"))
      return;

    setDeleting(true);
    const result = await dispatch(deleteQuestionById(question.id));
    setDeleting(false);
    if (!deleteQuestionById.fulfilled.match(result)) return;

    const remainingQuestions = questions.filter(
      (item) => item.id !== question.id,
    );
    setQuestions(remainingQuestions);
    setQuestionIndex((current) =>
      current >= remainingQuestions.length ? 0 : current,
    );
    setSelectedIndex(null);
    setSubmitted(false);
    setNoteVisible(false);
  };

  return (
    <Box className="editor-page">
      <Box className="editor-heading">
        <Box>
          <Typography component="h1">Test</Typography>
        </Box>
        {/* <Typography className="subject-chip">{question.subject}</Typography> */}
        {question ? (
          <Typography color="text.secondary">
            Question {questionIndex + 1} of {questions.length}
          </Typography>
        ) : null}
      </Box>

      {question ? (
        <Paper variant="outlined" className="editor-card">
          <Box className="editor-card__body">
            <Typography component="h2" variant="h6" sx={{ mb: 3 }}>
              <QuestionValue value={question.content} />
            </Typography>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: 1.25,
              }}
            >
              {answers.map((answer, index) => {
                const isCorrect = answer.key === question.correctAnswer;
                const isSelected = selectedIndex === index;
                const resultColor =
                  submitted && isCorrect
                    ? "success.main"
                    : submitted && isSelected
                      ? "error.main"
                      : "divider";

                return (
                  <Button
                    key={answer.key}
                    variant="outlined"
                    disabled={submitted}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedIndex(index)}
                    sx={{
                      justifyContent: "flex-start",
                      gap: 1.5,
                      minHeight: 52,
                      px: 2,
                      color: "text.primary",
                      borderColor: resultColor,
                      bgcolor:
                        submitted && isCorrect
                          ? "success.light"
                          : submitted && isSelected
                            ? "error.light"
                            : isSelected
                              ? "action.selected"
                              : "background.paper",
                      textAlign: "left",
                      whiteSpace: "normal",
                    }}
                  >
                    <QuestionValue value={answer.text} />
                  </Button>
                );
              })}
            </Box>

            {question.note ? (
              <Box sx={{ mt: 2 }}>
                <Button
                  aria-expanded={noteVisible}
                  aria-controls="question-note"
                  onClick={() => setNoteVisible((visible) => !visible)}
                >
                  {noteVisible ? "Hide note" : "Show note"}
                </Button>
                {noteVisible ? (
                  <Box
                    id="question-note"
                    role="region"
                    aria-label="Note"
                    sx={{ mt: 1 }}
                  >
                    <QuestionValue value={question.note} />
                  </Box>
                ) : null}
              </Box>
            ) : null}

            {submitted ? (
              <Alert
                severity={isCorrect ? "success" : "error"}
                icon={<CheckCircleOutlineRoundedIcon />}
                sx={{ mt: 2 }}
                role="status"
              >
                {isCorrect
                  ? "Correct!"
                  : `Incorrect. The correct answer is ${answerKeys[answers.findIndex((answer) => answer.key === question.correctAnswer)]}.`}
              </Alert>
            ) : null}

            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                mt: 3,
              }}
            >
              <Box sx={{ display: "flex", gap: 1 }}>
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<DeleteRoundedIcon />}
                  disabled={deleting}
                  onClick={() => void deleteCurrentQuestion()}
                >
                  {deleting ? "Deleting..." : "Delete"}
                </Button>
              </Box>

              <Box sx={{ display: "flex", gap: 1 }}>
                <Button
                  variant="outlined"
                  startIcon={<ArrowBackRoundedIcon />}
                  onClick={goToPreviousQuestion}
                >
                  Previous
                </Button>
                <Button
                  variant="contained"
                  endIcon={<ArrowForwardRoundedIcon />}
                  onClick={goToNextQuestion}
                >
                  Next
                </Button>
              </Box>

              {!submitted && (
                <Button
                  variant="contained"
                  disabled={selectedIndex === null}
                  onClick={() => setSubmitted(true)}
                >
                  Submit answer
                </Button>
              )}
            </Box>
          </Box>
        </Paper>
      ) : (
        <Alert severity="info">There are no questions available to test.</Alert>
      )}
    </Box>
  );
}
