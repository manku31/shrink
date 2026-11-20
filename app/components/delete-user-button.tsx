"use client";

import { useState, useTransition } from "react";
import { deactivateUser } from "../actions/users";
import { ConfirmDialog } from "./confirm-dialog";

/** Asks for confirmation, then deactivates the user (and so all of their links). */
export function DeleteUserButton({ id, username, links }: { id: string; username: string; links: number }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Delete user ${username}`}
        className="rounded-md border border-red-200 px-3 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/10 md:py-1"
      >
        Delete
      </button>
      <ConfirmDialog
        open={open}
        pending={pending}
        destructive
        title={`Delete ${username}?`}
        message={
          links > 0
            ? `${username} will lose access, and their ${links} ${links === 1 ? "short link" : "short links"} will stop redirecting.`
            : `${username} will lose access to their account.`
        }
        confirmLabel="Delete user"
        onCancel={() => setOpen(false)}
        onConfirm={() =>
          start(async () => {
            const fd = new FormData();
            fd.set("id", id);
            await deactivateUser(fd);
            setOpen(false);
          })
        }
      />
    </>
  );
}
