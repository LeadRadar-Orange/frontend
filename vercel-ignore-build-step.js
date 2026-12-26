const allowedBranches = ["main", "staging", "dev"]

const branch = process.env.VERCEL_GIT_COMMIT_REF

if (allowedBranches.includes(branch)) {
  process.exit(1)
}

process.exit(0)
