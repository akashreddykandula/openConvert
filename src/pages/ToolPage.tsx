import { ChevronRight } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { Converter } from "../components/conversion/Converter";
import { getTool } from "../config/tools";
import NotFound from "./NotFound";

export default function ToolPage({ fixedId }: { fixedId?: string }) {
  const params = useParams();
  const tool = getTool(fixedId ?? params.id);
  if (!tool) return <NotFound />;

  const accepted = tool.accept
    .slice(0, 6)
    .map((ext) => ext.toUpperCase())
    .join(", ");
  const extraCount =
    tool.accept.length > 6 ? ` +${tool.accept.length - 6}` : "";

  return (
    <div className="container-page py-8 sm:py-12">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-6 text-xs font-medium text-slate-500 dark:text-slate-400"
      >
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link
              to="/"
              className="transition-colors hover:text-slate-900 dark:hover:text-slate-100"
            >
              Home
            </Link>
          </li>
          <li aria-hidden className="text-slate-400 dark:text-slate-600">
            <ChevronRight size={13} />
          </li>
          <li>
            <Link
              to="/tools"
              className="transition-colors hover:text-slate-900 dark:hover:text-slate-100"
            >
              All Tools
            </Link>
          </li>
          <li aria-hidden className="text-slate-400 dark:text-slate-600">
            <ChevronRight size={13} />
          </li>
          <li
            aria-current="page"
            className="text-slate-900 dark:text-slate-100"
          >
            {tool.title}
          </li>
        </ol>
      </nav>

      {/* Header */}
      <header className="mb-8 flex flex-col justify-between gap-5 border-b border-slate-200 pb-6 sm:pb-8 lg:flex-row lg:items-end dark:border-slate-800">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-slate-50">
            {tool.title}
          </h1>
          <p className="muted mt-2.5 text-sm leading-relaxed sm:text-base">
            {tool.description}
          </p>
        </div>

        {/* Functional Metadata */}
        <dl className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600 dark:text-slate-400">
          <div>
            <dt className="font-medium text-slate-400 dark:text-slate-500">
              Output
            </dt>
            <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
              {tool.outputLabel}
            </dd>
          </div>
          <div
            className="hidden h-7 w-px bg-slate-200 sm:block dark:bg-slate-800"
            aria-hidden
          />
          <div>
            <dt className="font-medium text-slate-400 dark:text-slate-500">
              Accepts
            </dt>
            <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
              {accepted}
              {extraCount}
            </dd>
          </div>
          <div
            className="hidden h-7 w-px bg-slate-200 sm:block dark:bg-slate-800"
            aria-hidden
          />
          <div>
            <dt className="font-medium text-slate-400 dark:text-slate-500">
              Max size
            </dt>
            <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums dark:text-slate-100">
              {tool.maxSizeMB} MB
            </dd>
          </div>
        </dl>
      </header>

      {/* Workspace */}
      <Converter key={tool.id} tool={tool} />
    </div>
  );
}
