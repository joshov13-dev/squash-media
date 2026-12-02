# Contributing

Thanks for helping. Bug reports, ideas and pull requests are all welcome.

## Reporting a problem

Open a [new issue](https://github.com/joshov13-dev/squash-media/issues/new) and say what you did, what you expected and what happened.

- If a file failed, click **Failed** on it, then **Copy details**, and paste that in.
- For anything else, attach the log: open **Settings** > **General** > **Diagnostics** and click **Copy the log**.

Copy details leaves out the file's folder. The log includes file names and folders, so read it and remove anything private before posting.

Security problems go privately, as described in [SECURITY.md](SECURITY.md).

## Changing the code

1. Set up the project as described in [docs/DEVELOPING.md](docs/DEVELOPING.md).
2. Make your change on a branch. Keep it to one thing.
3. Run `npm run check` (typecheck, lint and tests). `npm run fix` formats the code. Add a test for anything you fix.
4. If the window looks different, update the screenshots (see "Screenshots" in the developer guide), [docs/USER-GUIDE.md](docs/USER-GUIDE.md) and the in-app Help.
5. Open a pull request saying what changed and how you checked it.

A few things to keep in mind:

- **Don't break existing installs.** Leave the app id and download file names as they are, and add a migration if saved settings change shape.
- **Originals come first.** Any change near saving, replacing or undoing files needs a test that uses real files in a temp folder.
- **Licences.** New packages must use a licence on the allowed list in `scripts/third-party-licenses.mjs`. The build checks this.
- **Writing style.** Text people read in the app uses plain UK English and sentence case, with no em dashes. Error messages say what happened and what to do next. [DESIGN.md](DESIGN.md) covers the look.

By contributing you agree that your work is released under the [MIT licence](LICENSE).
