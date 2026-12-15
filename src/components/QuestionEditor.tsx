"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  FormHelperText,
  Paper,
  Skeleton,
  Typography,
} from "@mui/material";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import { z } from "zod";
import { api } from "@/api";
import { useAppDispatch } from "@/store/hooks";
import { fetchQuestions } from "@/store/questionsSlice";
import type { QuestionInput } from "@/types/question";
import { ClipboardField } from "./ClipboardField";

type QuestionFormInput = Omit<QuestionInput, "correctAnswer"> & {
  correctAnswer: QuestionInput["correctAnswer"] | "";
};

const questionSchema = z.object({
  subject: z.string().trim().min(0),
  content: z.string().trim().min(1, "Question content is required."),
  answerA: z.string().trim().min(1, "Answer A is required."),
  answerB: z.string().trim().min(0),
  answerC: z.string().trim().min(0),
  answerD: z.string().trim().min(0),
  answerE: z.string().trim().min(0),
  correctAnswer: z.enum(["A", "B", "C", "D", "E"], {
    message: "Select A, B, C, D, or E.",
  }),
  note: z.string(),
});

interface QuestionEditorProps {
  questionId?: number;
  duplicateQuestionId?: number;
}

const emptyInput: QuestionFormInput = {
  subject: "Math",
  content: "",
  answerA: "",
  answerB: "",
  answerC: "",
  answerD: "",
  answerE: "",
  correctAnswer: "",
  note: "",
};

export function QuestionEditor({
  questionId,
  duplicateQuestionId,
}: QuestionEditorProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [input, setInput] = useState<QuestionFormInput>(emptyInput);
  const [loading, setLoading] = useState(
    Boolean(questionId || duplicateQuestionId),
  );
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    const sourceQuestionId = questionId ?? duplicateQuestionId;
    if (!sourceQuestionId) return;
    let active = true;
    void api
      .getQuestion(sourceQuestionId)
      .then((question) => {
        if (!active) return;
        setInput({
          subject: question.subject ?? "Math",
          content: question.content ?? "",
          answerA: question.answerA ?? "",
          answerB: question.answerB ?? "",
          answerC: question.answerC ?? "",
          answerD: question.answerD ?? "",
          answerE: question.answerE ?? "",
          correctAnswer: question.correctAnswer ?? "",
          note: question.note ?? "",
        });
      })
      .catch((caught: unknown) => {
        if (active)
          setLoadError(
            caught instanceof Error
              ? caught.message
              : "We couldn't load this question.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [questionId, duplicateQuestionId]);

  const update = (field: keyof QuestionFormInput, value: string) => {
    setInput((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: "" }));
  };

  const save = async () => {
    setSaveError(null);
    setFieldErrors({});

    const result = questionSchema.safeParse(input);
    if (!result.success) {
      const errors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const field = issue.path[0];
        if (typeof field === "string") errors[field] = issue.message;
      });
      setFieldErrors(errors);
      setSaveError("Could not save question. Review the highlighted fields.");
      return;
    }

    setSaving(true);
    try {
      if (questionId) await api.updateQuestion(questionId, result.data);
      else await api.createQuestion(result.data);
      await dispatch(fetchQuestions());
      router.push("/");
    } catch (caught) {
      setSaveError(
        caught instanceof Error
          ? caught.message
          : "We couldn't save this question.",
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteQuestion = async () => {
    if (!questionId) return;
    try {
      await api.deleteQuestion(questionId);
      setDeleteOpen(false);
      router.push("/");
    } catch (caught) {
      setSaveError(
        caught instanceof Error
          ? caught.message
          : "We couldn't delete this question.",
      );
      setDeleteOpen(false);
    }
  };

  if (loading) {
    return (
      <Paper elevation={0} className="editor-loading state-card">
        <Typography variant="h5">Loading question</Typography>
        <Box className="loading-rows">
          <Skeleton height={50} />
          <Skeleton height={120} />
          <Skeleton height={50} />
        </Box>
      </Paper>
    );
  }

  if (loadError) {
    return (
      <Alert
        severity="error"
        action={
          <Button component={Link} href="/" color="inherit" size="small">
            Back to Questions
          </Button>
        }
        className="state-card"
      >
        <strong>Could not load question</strong>
        <Typography component="p" variant="body2">
          {loadError}
        </Typography>
      </Alert>
    );
  }

  return (
    <Box className="editor-page">
      <Box className="editor-heading">
        <Box>
          <Typography component="p" className="hero-eyebrow">
            Question details
          </Typography>
          <Typography component="h1">
            {questionId ? "Edit Question" : "Create Question"}
          </Typography>
          <Typography color="text.secondary">
            Add a question, five answers, and optional clipboard images
          </Typography>
        </Box>
      </Box>

      {saveError ? (
        <Alert severity="error" className="editor-alert">
          <strong>{saveError}</strong>
        </Alert>
      ) : null}

      <Paper elevation={0} className="editor-card">
        <Box className="editor-card__header">
          <Typography variant="h6">Question details</Typography>
          <Box component="span" className="subject-chip">
            {input.subject || "Uncategorized"}
          </Box>
        </Box>
        <Box className="editor-card__body">
          <Box className="editor-form-grid">
            <Box className="editor-field editor-field--full">
              <ClipboardField
                label="Question content"
                value={input.content}
                onChange={(value) => update("content", value)}
                multiline
                required
                error={Boolean(fieldErrors.content)}
                helperText={fieldErrors.content}
                minRows={4}
              />
            </Box>
            {(["A", "B", "C", "D", "E"] as const).map((answer) => {
              const field = `answer${answer}` as
                | "answerA"
                | "answerB"
                | "answerC"
                | "answerD"
                | "answerE";
              const isCorrectAnswer = input.correctAnswer === answer;
              return (
                <Box
                  className={`editor-field answer-option${isCorrectAnswer ? " answer-option--correct" : ""}`}
                  key={answer}
                  sx={{
                    border: isCorrectAnswer
                      ? "2px solid"
                      : "1px solid transparent",
                    borderColor: isCorrectAnswer
                      ? "success.dark"
                      : "transparent",
                    backgroundColor: isCorrectAnswer
                      ? "rgba(46, 125, 50, 0.1)"
                      : "transparent",
                    boxShadow: isCorrectAnswer
                      ? "0 0 0 3px rgba(46, 125, 50, 0.1)"
                      : "none",
                  }}
                >
                  <FormControlLabel
                    control={
                      <Checkbox
                        color={isCorrectAnswer ? "success" : "primary"}
                        checked={input.correctAnswer === answer}
                        onChange={(event) =>
                          update(
                            "correctAnswer",
                            event.target.checked ? answer : "",
                          )
                        }
                      />
                    }
                    label={`Correct answer ${answer}`}
                    sx={
                      isCorrectAnswer
                        ? {
                            color: "success.dark",
                            "& .MuiFormControlLabel-label": {
                              fontWeight: 700,
                            },
                          }
                        : undefined
                    }
                  />
                  <ClipboardField
                    label={`Answer ${answer}`}
                    value={input[field]}
                    onChange={(value) => update(field, value)}
                    multiline
                    required
                    error={Boolean(fieldErrors[field])}
                    helperText={fieldErrors[field]}
                    minRows={2}
                  />
                </Box>
              );
            })}
            {fieldErrors.correctAnswer ? (
              <FormHelperText error className="editor-field--full">
                {fieldErrors.correctAnswer}
              </FormHelperText>
            ) : null}

            <Box className="editor-field editor-field--full">
              <ClipboardField
                label="Note"
                value={input.note}
                onChange={(value) => update("note", value)}
                multiline
                minRows={3}
              />
            </Box>
          </Box>
        </Box>
      </Paper>

      <Box className="editor-actions">
        {questionId ? (
          <Button
            color="error"
            variant="outlined"
            startIcon={<DeleteRoundedIcon />}
            onClick={() => setDeleteOpen(true)}
          >
            Delete
          </Button>
        ) : null}{" "}
        <Button
          component={Link}
          href="/"
          startIcon={<ArrowBackRoundedIcon />}
          variant="outlined"
        >
          Back to Questions
        </Button>{" "}
        <Button
          variant="contained"
          startIcon={questionId ? <CheckRoundedIcon /> : <AddRoundedIcon />}
          disabled={saving}
          onClick={() => void save()}
        >
          {saving ? "Saving…" : questionId ? "Save changes" : "Create Question"}
        </Button>
      </Box>

      <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}>
        <DialogTitle>Delete question permanently?</DialogTitle>
        <DialogContent>
          <Typography>This action cannot be undone.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteOpen(false)}>Cancel</Button>
          <Button
            color="error"
            variant="contained"
            startIcon={<DeleteRoundedIcon />}
            onClick={() => void deleteQuestion()}
          >
            Delete question permanently
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
