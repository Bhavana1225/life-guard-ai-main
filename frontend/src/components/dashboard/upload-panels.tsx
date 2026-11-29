import { useRef, useState } from "react";

import {
  FileText,
  ImageIcon,
  Loader2,
  UploadCloud,
  ShieldCheck,
  RotateCcw,
  AlertTriangle,
  CircleCheck,
  AlertCircle,
  Stethoscope,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { GlassPanel } from "@/components/glass-panel";

import {
  apiUploadImage,
  apiUploadReport,
  type UploadResult,
} from "@/lib/api";


/* =========================================================
   TYPES
========================================================= */

interface UploadPrediction {
  condition: string;
  description: string;
  confidence: number;
}


/* =========================================================
   CONSTANTS
========================================================= */

const MAX_BYTES = 15 * 1024 * 1024;


/* =========================================================
   HELPERS
========================================================= */

function getStatus(
  item: {
    status?: string | null;
  }
): string {

  return (
    item.status ||
    "UNCLASSIFIED"
  ).toUpperCase();
}


function isAbnormalStatus(
  status: string
): boolean {

  return (
    status === "LOW" ||
    status === "HIGH" ||
    status === "ABNORMAL" ||
    status === "CRITICAL"
  );
}


function getWarningLevel(
  result: UploadResult
): "normal" | "warning" | "urgent" {

  const items =
    result.extracted || [];


  const urgent =
    items.some(
      (item) => {

        const status =
          getStatus(item);

        return (
          status === "CRITICAL" ||
          status === "URGENT"
        );
      }
    );


  if (urgent) {
    return "urgent";
  }


  const abnormalCount =
    items.filter(
      (item) =>
        isAbnormalStatus(
          getStatus(item)
        )
    ).length;


  if (abnormalCount > 0) {
    return "warning";
  }


  return "normal";
}


function getAbnormalResults(
  result: UploadResult
) {

  return (
    result.extracted || []
  ).filter(
    (item) =>
      isAbnormalStatus(
        getStatus(item)
      )
  );
}


/* =========================================================
   DYNAMIC REPORT PRECAUTIONS
========================================================= */

function ReportPrecautions({
  result,
}: {
  result: UploadResult;
}) {

  const abnormalResults =
    getAbnormalResults(result);


  const warningLevel =
    getWarningLevel(result);


  const summary =
    result.summary;


  /* -------------------------------------------------------
     No abnormal results
  ------------------------------------------------------- */

  if (
    warningLevel === "normal" &&
    abnormalResults.length === 0
  ) {

    return (

      <div
        className="
          rounded-2xl
          border
          border-emerald-500/20
          bg-emerald-500/5
          p-4
        "
      >

        <div
          className="
            flex
            items-start
            gap-3
          "
        >

          <span
            className="
              grid
              size-9
              shrink-0
              place-items-center
              rounded-xl
              bg-emerald-500/10
              text-emerald-600
            "
          >

            <CircleCheck
              className="size-5"
            />

          </span>


          <div>

            <h4
              className="
                text-sm
                font-bold
              "
            >

              No abnormal values detected

            </h4>


            <p
              className="
                mt-1
                text-xs
                leading-5
                text-muted-foreground
              "
            >

              The available results were within the
              reference ranges provided by the report.
              Continue routine monitoring and discuss
              the complete report with your healthcare
              professional when appropriate.

            </p>

          </div>

        </div>

      </div>

    );
  }


  /* -------------------------------------------------------
     URGENT / PROMPT REVIEW
  ------------------------------------------------------- */

  if (
    warningLevel === "urgent"
  ) {

    return (

      <div
        className="
          rounded-2xl
          border
          border-red-500/30
          bg-red-500/10
          p-4
        "
      >

        <div
          className="
            flex
            items-start
            gap-3
          "
        >

          <span
            className="
              grid
              size-9
              shrink-0
              place-items-center
              rounded-xl
              bg-red-500/15
              text-red-600
            "
          >

            <AlertCircle
              className="size-5"
            />

          </span>


          <div className="min-w-0">

            <h4
              className="
                text-sm
                font-bold
                text-red-700
                dark:text-red-400
              "
            >

              Prompt medical review recommended

            </h4>


            <p
              className="
                mt-1
                text-xs
                leading-5
                text-muted-foreground
              "
            >

              One or more results were flagged by
              the document-analysis system for prompt
              review. Do not interpret these findings
              in isolation. Discuss the report with a
              qualified healthcare professional.

            </p>


            {abnormalResults.length > 0 && (

              <div
                className="
                  mt-3
                  space-y-2
                "
              >

                {abnormalResults
                  .slice(0, 5)
                  .map(
                    (item, index) => (

                      <div
                        key={`${item.label}-${index}`}
                        className="
                          rounded-xl
                          border
                          border-red-500/15
                          bg-background/40
                          p-3
                        "
                      >

                        <div
                          className="
                            flex
                            items-start
                            justify-between
                            gap-3
                          "
                        >

                          <div>

                            <p
                              className="
                                text-xs
                                font-semibold
                              "
                            >

                              {item.label}

                            </p>


                            <p
                              className="
                                mt-1
                                text-xs
                                text-muted-foreground
                              "
                            >

                              Result: {item.value}

                            </p>

                          </div>


                          <span
                            className="
                              shrink-0
                              rounded-full
                              bg-red-500/10
                              px-2
                              py-1
                              text-[10px]
                              font-bold
                              text-red-600
                            "
                          >

                            {getStatus(item)}

                          </span>

                        </div>


                        {item.referenceRange && (

                          <p
                            className="
                              mt-1.5
                              text-[11px]
                              text-muted-foreground
                            "
                          >

                            Reference:
                            {" "}
                            {item.referenceRange}

                          </p>

                        )}

                      </div>

                    )
                  )}

              </div>

            )}

          </div>

        </div>

      </div>

    );
  }


  /* -------------------------------------------------------
     GENERAL ABNORMAL RESULTS
  ------------------------------------------------------- */

  return (

    <div
      className="
        rounded-2xl
        border
        border-amber-500/30
        bg-amber-500/10
        p-4
      "
    >

      <div
        className="
          flex
          items-start
          gap-3
        "
      >

        <span
          className="
            grid
            size-9
            shrink-0
            place-items-center
            rounded-xl
            bg-amber-500/15
            text-amber-600
          "
        >

          <AlertTriangle
            className="size-5"
          />

        </span>


        <div className="min-w-0">

          <h4
            className="
              text-sm
              font-bold
              text-amber-700
              dark:text-amber-400
            "
          >

            Some results need attention

          </h4>


          <p
            className="
              mt-1
              text-xs
              leading-5
              text-muted-foreground
            "
          >

            {abnormalResults.length} result
            {abnormalResults.length === 1
              ? ""
              : "s"}{" "}
            fall outside the reference range
            provided in the uploaded report.

            These findings should be reviewed with
            a healthcare professional rather than
            interpreted on their own.

          </p>


          {/* =================================================
              SUMMARY
          ================================================= */}

          {summary && (

            <div
              className="
                mt-3
                grid
                grid-cols-2
                gap-2
                sm:grid-cols-4
              "
            >

              <div
                className="
                  rounded-xl
                  bg-background/40
                  p-2.5
                  text-center
                "
              >

                <p
                  className="
                    text-lg
                    font-bold
                  "
                >

                  {summary.totalTests}

                </p>


                <p
                  className="
                    text-[10px]
                    text-muted-foreground
                  "
                >

                  Tests

                </p>

              </div>


              <div
                className="
                  rounded-xl
                  bg-amber-500/10
                  p-2.5
                  text-center
                "
              >

                <p
                  className="
                    text-lg
                    font-bold
                    text-amber-600
                  "
                >

                  {summary.low}

                </p>


                <p
                  className="
                    text-[10px]
                    text-muted-foreground
                  "
                >

                  Low

                </p>

              </div>


              <div
                className="
                  rounded-xl
                  bg-red-500/10
                  p-2.5
                  text-center
                "
              >

                <p
                  className="
                    text-lg
                    font-bold
                    text-red-600
                  "
                >

                  {summary.high}

                </p>


                <p
                  className="
                    text-[10px]
                    text-muted-foreground
                  "
                >

                  High

                </p>

              </div>


              <div
                className="
                  rounded-xl
                  bg-emerald-500/10
                  p-2.5
                  text-center
                "
              >

                <p
                  className="
                    text-lg
                    font-bold
                    text-emerald-600
                  "
                >

                  {summary.normal}

                </p>


                <p
                  className="
                    text-[10px]
                    text-muted-foreground
                  "
                >

                  Normal

                </p>

              </div>

            </div>

          )}


          {/* =================================================
              ABNORMAL VALUES
          ================================================= */}

          <div
            className="
              mt-3
              space-y-2
            "
          >

            {abnormalResults
              .slice(0, 6)
              .map(
                (item, index) => {

                  const status =
                    getStatus(item);


                  const isHigh =
                    status === "HIGH";


                  return (

                    <div
                      key={`${item.label}-${index}`}
                      className="
                        rounded-xl
                        border
                        border-amber-500/15
                        bg-background/40
                        p-3
                      "
                    >

                      <div
                        className="
                          flex
                          items-start
                          justify-between
                          gap-3
                        "
                      >

                        <div
                          className="
                            min-w-0
                          "
                        >

                          <p
                            className="
                              text-xs
                              font-semibold
                            "
                          >

                            {item.label}

                          </p>


                          <p
                            className="
                              mt-1
                              text-xs
                              text-muted-foreground
                            "
                          >

                            Result:
                            {" "}
                            {item.value}

                          </p>


                          {item.referenceRange && (

                            <p
                              className="
                                mt-1
                                text-[11px]
                                text-muted-foreground
                              "
                            >

                              Reference:
                              {" "}
                              {item.referenceRange}

                            </p>

                          )}

                        </div>


                        <span
                          className={`
                            shrink-0
                            rounded-full
                            px-2.5
                            py-1
                            text-[10px]
                            font-bold

                            ${
                              isHigh
                                ? "bg-red-500/10 text-red-600"
                                : "bg-amber-500/10 text-amber-600"
                            }
                          `}
                        >

                          {status}

                        </span>

                      </div>

                    </div>

                  );
                }
              )}

          </div>


          {abnormalResults.length > 6 && (

            <p
              className="
                mt-2
                text-[11px]
                text-muted-foreground
              "
            >

              +
              {" "}
              {abnormalResults.length - 6}
              {" "}
              additional result
              {abnormalResults.length - 6 === 1
                ? ""
                : "s"}{" "}
              outside the reference range.

            </p>

          )}

        </div>

      </div>

    </div>

  );
}


/* =========================================================
   UPLOAD CARD
========================================================= */

function UploadCard({
  kind,
  title,
  hint,
  accept,
  onUpload,
}: {
  kind: "report" | "image";

  title: string;

  hint: string;

  accept: string;

  onUpload: (
    file: File
  ) => Promise<UploadResult>;
}) {

  const inputRef =
    useRef<HTMLInputElement>(null);


  const [busy, setBusy] =
    useState(false);


  const [dragging, setDragging] =
    useState(false);


  const [result, setResult] =
    useState<UploadResult | null>(null);


  const [previewUrl, setPreviewUrl] =
    useState<string | null>(null);


  const Icon =
    kind === "report"
      ? FileText
      : ImageIcon;


  /* =======================================================
     FILE HANDLER
  ======================================================= */

  async function handleFile(
    file?: File | null
  ) {

    if (!file) {
      return;
    }


    if (file.size > MAX_BYTES) {

      toast.error(
        "File is larger than 15 MB."
      );

      return;
    }


    if (
      kind === "image" &&
      file.type.startsWith("image/")
    ) {

      const objectUrl =
        URL.createObjectURL(file);

      setPreviewUrl(objectUrl);
    }


    setBusy(true);


    try {

      const uploaded =
        await onUpload(file);


      setResult(uploaded);


      toast.success(
        `${file.name} analysed successfully`
      );

    } catch (error) {

      console.error(
        "UPLOAD ERROR:",
        error
      );


      toast.error(
        error instanceof Error
          ? error.message
          : "Upload failed — please try again."
      );


      setPreviewUrl(null);

    } finally {

      setBusy(false);


      if (inputRef.current) {
        inputRef.current.value = "";
      }

    }

  }


  /* =======================================================
     CLEAR RESULT
  ======================================================= */

  function clearResult() {

    setResult(null);


    if (previewUrl) {

      URL.revokeObjectURL(
        previewUrl
      );

    }


    setPreviewUrl(null);
  }


  /* =======================================================
     DRAG & DROP
  ======================================================= */

  function handleDragOver(
    event: React.DragEvent<HTMLButtonElement>
  ) {

    event.preventDefault();

    setDragging(true);
  }


  function handleDragLeave() {

    setDragging(false);
  }


  function handleDrop(
    event: React.DragEvent<HTMLButtonElement>
  ) {

    event.preventDefault();

    setDragging(false);


    const file =
      event.dataTransfer.files?.[0];


    void handleFile(file);
  }


  /* =======================================================
     RENDER
  ======================================================= */

  return (

    <GlassPanel className="p-6">

      {/* ===================================================
          HEADER
      =================================================== */}

      <div className="flex items-center gap-3">

        <span
          className="
            grid
            size-10
            shrink-0
            place-items-center
            rounded-2xl
            bg-primary/12
            text-primary
          "
        >

          <Icon className="size-5" />

        </span>


        <div className="min-w-0">

          <h3 className="truncate text-lg font-bold">

            {title}

          </h3>


          <p className="truncate text-sm text-muted-foreground">

            {hint}

          </p>

        </div>

      </div>


      {/* ===================================================
          UPLOAD AREA
      =================================================== */}

      {!result && (

        <button
          type="button"
          disabled={busy}
          onClick={() =>
            inputRef.current?.click()
          }
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`
            mt-5
            flex
            w-full
            flex-col
            items-center
            gap-2
            rounded-2xl
            border-2
            border-dashed
            px-4
            py-8
            text-center
            transition-colors

            ${
              dragging
                ? "border-primary bg-primary/8"
                : "border-border/80 hover:border-primary/50"
            }

            ${
              busy
                ? "cursor-wait opacity-80"
                : "cursor-pointer"
            }
          `}
        >

          {busy ? (

            <Loader2
              className="
                size-7
                animate-spin
                text-primary
              "
            />

          ) : (

            <UploadCloud
              className="
                size-7
                text-primary
              "
            />

          )}


          <span
            className="
              text-sm
              font-medium
            "
          >

            {busy
              ? "Analysing with AI…"
              : "Drop a file or click to browse"}

          </span>


          <span
            className="
              text-xs
              text-muted-foreground
            "
          >

            {accept.replaceAll(
              ",",
              " · "
            )}

            {" — up to 15 MB"}

          </span>

        </button>

      )}


      {/* ===================================================
          FILE INPUT
      =================================================== */}

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(event) =>
          void handleFile(
            event.target.files?.[0]
          )
        }
      />


      {/* ===================================================
          RESULT
      =================================================== */}

      {result && (

        <div
          className="
            mt-5
            animate-rise
            space-y-4
          "
        >

          {/* =================================================
              IMAGE PREVIEW
          ================================================= */}

          {kind === "image" &&
            previewUrl && (

              <div
                className="
                  overflow-hidden
                  rounded-2xl
                  border
                  border-border/70
                  bg-background/40
                "
              >

                <img
                  src={previewUrl}
                  alt="Uploaded medical image"
                  className="
                    mx-auto
                    max-h-72
                    w-full
                    object-contain
                  "
                />

              </div>

            )}


          {/* =================================================
              FILE NAME + INSIGHT
          ================================================= */}

          <div
            className="
              rounded-2xl
              border
              border-border/70
              bg-background/45
              p-4
            "
          >

            <p
              className="
                truncate
                text-sm
                font-semibold
              "
            >

              {result.fileName}

            </p>


            <p
              className="
                mt-1.5
                text-sm
                text-muted-foreground
              "
            >

              {result.insight}

            </p>

          </div>


          {/* =================================================
              REPORT PRECAUTIONS
          ================================================= */}

          {kind === "report" && (

            <ReportPrecautions
              result={result}
            />

          )}


          {/* =================================================
              EXTRACTED INFORMATION
          ================================================= */}

          <div>

            {kind === "report" && (

              <div
                className="
                  mb-3
                  flex
                  items-center
                  gap-2
                "
              >

                <Stethoscope
                  className="
                    size-4
                    text-primary
                  "
                />


                <h4
                  className="
                    text-sm
                    font-bold
                  "
                >

                  Report Results

                </h4>

              </div>

            )}


            <dl
              className="
                grid
                gap-3
                sm:grid-cols-2
              "
            >

              {result.extracted.map(
                (item, index) => {

                  const status =
                    getStatus(item);


                  const abnormal =
                    isAbnormalStatus(
                      status
                    );


                  return (

                    <div
                      key={`${item.label}-${index}`}
                      className={`
                        rounded-xl
                        border
                        px-3
                        py-3

                        ${
                          abnormal
                            ? status === "HIGH"
                              ? "border-red-500/25 bg-red-500/5"
                              : "border-amber-500/25 bg-amber-500/5"
                            : "border-transparent bg-muted/60"
                        }
                      `}
                    >

                      <div
                        className="
                          flex
                          items-start
                          justify-between
                          gap-2
                        "
                      >

                        <dt
                          className="
                            text-[11px]
                            uppercase
                            tracking-wider
                            text-muted-foreground
                          "
                        >

                          {item.label}

                        </dt>


                        {kind === "report" &&
                          abnormal && (

                            <span
                              className={`
                                shrink-0
                                rounded-full
                                px-2
                                py-0.5
                                text-[9px]
                                font-bold

                                ${
                                  status === "HIGH"
                                    ? "bg-red-500/10 text-red-600"
                                    : "bg-amber-500/10 text-amber-600"
                                }
                              `}
                            >

                              {status}

                            </span>

                          )}

                      </div>


                      <dd
                        className="
                          mt-1
                          text-sm
                          font-semibold
                        "
                      >

                        {item.value}

                      </dd>


                      {kind === "report" &&
                        item.referenceRange && (

                          <p
                            className="
                              mt-1
                              text-[10px]
                              text-muted-foreground
                            "
                          >

                            Reference:
                            {" "}
                            {item.referenceRange}

                          </p>

                        )}

                    </div>

                  );

                }
              )}

            </dl>

          </div>


          {/* =================================================
              DEEP LEARNING TOP PREDICTIONS
          ================================================= */}

          {kind === "image" &&
            result.topPredictions &&
            result.topPredictions.length > 0 && (

              <div
                className="
                  rounded-2xl
                  border
                  border-border/70
                  bg-background/45
                  p-4
                "
              >

                <div className="mb-4">

                  <h4
                    className="
                      text-base
                      font-bold
                    "
                  >

                    Other Possible Predictions

                  </h4>


                  <p
                    className="
                      mt-1
                      text-xs
                      text-muted-foreground
                    "
                  >

                    Ranked predictions returned by
                    the deep learning model.

                  </p>

                </div>


                <div className="space-y-3">

                  {result.topPredictions
                    .slice(1, 3)
                    .map(
                      (
                        prediction: UploadPrediction,
                        index
                      ) => (

                        <div
                          key={`${prediction.condition}-${index}`}
                          className="
                            rounded-xl
                            border
                            border-border/60
                            bg-muted/40
                            p-3
                          "
                        >

                          <div
                            className="
                              flex
                              items-start
                              justify-between
                              gap-3
                            "
                          >

                            <div
                              className="
                                min-w-0
                              "
                            >

                              <p
                                className="
                                  text-sm
                                  font-semibold
                                "
                              >

                                {prediction.description}

                              </p>


                              <p
                                className="
                                  mt-1
                                  text-xs
                                  font-medium
                                  text-muted-foreground
                                "
                              >

                                {prediction.condition}

                              </p>

                            </div>


                            <span
                              className="
                                shrink-0
                                rounded-full
                                bg-primary/10
                                px-2.5
                                py-1
                                text-xs
                                font-semibold
                                text-primary
                              "
                            >

                              {prediction.confidence}%

                            </span>

                          </div>


                          <div
                            className="
                              mt-3
                              h-1.5
                              overflow-hidden
                              rounded-full
                              bg-muted
                            "
                          >

                            <div
                              className="
                                h-full
                                rounded-full
                                bg-primary
                                transition-all
                              "
                              style={{
                                width:
                                  `${Math.min(
                                    100,
                                    Math.max(
                                      0,
                                      prediction.confidence
                                    )
                                  )}%`,
                              }}
                            />

                          </div>

                        </div>

                      )
                    )}

                </div>

              </div>

            )}


          {/* =================================================
              SCREENING ASSISTANCE
          ================================================= */}

          {kind === "image" && (

            <div
              className="
                rounded-2xl
                border
                border-primary/20
                bg-primary/5
                p-4
              "
            >

              <div
                className="
                  flex
                  items-start
                  gap-3
                "
              >

                <span
                  className="
                    grid
                    size-9
                    shrink-0
                    place-items-center
                    rounded-xl
                    bg-primary/10
                    text-primary
                  "
                >

                  <ShieldCheck
                    className="size-5"
                  />

                </span>


                <div>

                  <h4
                    className="
                      text-sm
                      font-bold
                    "
                  >

                    Screening Assistance

                  </h4>


                  <p
                    className="
                      mt-1
                      text-xs
                      leading-5
                      text-muted-foreground
                    "
                  >

                    {result.disclaimer ||
                      "This AI result is for screening assistance only and should not replace evaluation by a qualified healthcare professional."}

                  </p>

                </div>

              </div>

            </div>

          )}


          {/* =================================================
              REPORT DISCLAIMER
          ================================================= */}

          {kind === "report" && (

            <div
              className="
                rounded-2xl
                border
                border-primary/20
                bg-primary/5
                p-4
              "
            >

              <div
                className="
                  flex
                  items-start
                  gap-3
                "
              >

                <ShieldCheck
                  className="
                    mt-0.5
                    size-5
                    shrink-0
                    text-primary
                  "
                />


                <p
                  className="
                    text-xs
                    leading-5
                    text-muted-foreground
                  "
                >

                  {result.disclaimer ||
                    "This automated report analysis is for informational and screening assistance only. It does not replace evaluation by a qualified healthcare professional."}

                </p>

              </div>

            </div>

          )}


          {/* =================================================
              ACTIONS
          ================================================= */}

          <div
            className="
              flex
              gap-2
            "
          >

            <Button
              variant="outline"
              className="
                flex-1
                rounded-xl
              "
              onClick={clearResult}
            >

              <RotateCcw
                className="mr-2 size-4"
              />

              Analyse another file

            </Button>

          </div>

        </div>

      )}

    </GlassPanel>

  );
}


/* =========================================================
   UPLOAD PANELS
========================================================= */

export function UploadPanels() {

  return (

    <div
      className="
        grid
        gap-4
        lg:grid-cols-2
      "
    >

      {/* ===================================================
          MEDICAL REPORT
      =================================================== */}

      <UploadCard

        kind="report"

        title="Lab report / PDF"

        hint="
          Blood panels, discharge summaries,
          prescriptions
        "

        accept=".pdf,.doc,.docx"

        onUpload={apiUploadReport}

      />


      {/* ===================================================
          MEDICAL IMAGE
      =================================================== */}

      <UploadCard

        kind="image"

        title="Medical image"

        hint="
          Skin, X-ray, wound or scan photograph
        "

        accept="
          .png,.jpg,.jpeg,.webp
        "

        onUpload={apiUploadImage}

      />

    </div>

  );
}