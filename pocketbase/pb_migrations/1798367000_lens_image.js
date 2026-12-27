migrate((app) => {
  const cases = app.findCollectionByNameOrId("surgery_cases");
  cases.fields.add(
    new FileField({
      name: "lens_image",
      required: false,
      maxSelect: 1,
      maxSize: 10 * 1024 * 1024,
      mimeTypes: ["image/jpeg", "image/png", "image/webp"],
      thumbs: ["240x160"],
      // Patient data: files are served only with a short-lived token that passes viewRule.
      protected: true,
    }),
  );
  app.save(cases);
}, (app) => {
  const cases = app.findCollectionByNameOrId("surgery_cases");
  cases.fields.removeByName("lens_image");
  app.save(cases);
});
