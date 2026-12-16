// Module 1 · My Profile & Account Settings: voiceover script, one entry per scene.
// Each beat is voiced as its own clip and starts at the same moment as its on-screen action,
// so a single line can be rewritten and re-voiced without touching the rest of the module.
// Plain English on purpose: assume the viewer has never heard Customer Success or SaaS jargon.

export const MODULE = { number: 1, title: "My Profile & Account Settings" };

export const SCENES = [
  {
    id: "scene-1",
    title: "Company Admin Login & Overview",
    beats: {
      intro:
        "Welcome to Retentia. In this short module, we'll look at My Profile: the page where every person in your company looks after their own details, their photo, and their password. " +
        "Everything you'll see uses Acme Cloud Corp, a made-up sample company filled with dummy data, so no real customer information is ever shown.",
      login:
        "We'll sign in as Daniel Ortiz, a Company Admin at Acme Cloud Corp. A Company Admin is simply the person who sets up and looks after Retentia for their organization. " +
        "Daniel types his work email and his password, and selects Sign in.",
      overview:
        "Retentia opens on the Overview screen. Down the left side is the main menu. " +
        "In the top right corner, you'll see Daniel's name, his role, and a small round profile badge. That badge is our doorway into My Profile.",
    },
  },
  {
    id: "scene-2",
    title: "Accessing My Profile",
    card: "Accessing My Profile",
    beats: {
      open:
        "There are two easy ways to reach My Profile. The first is the round badge in the top right corner, which is there on every page. " +
        "The second is the My profile link at the bottom of the left-hand menu, right under your name. Both open the same page.",
      tour:
        "My Profile is laid out as a set of cards, from top to bottom. The first card shows your basic account facts: your name, your email, your role, and your team. " +
        "Next is your profile photo. Then come your personal and employment details. And at the bottom, you can change your password. " +
        "Everything about you, in one place.",
    },
  },
  {
    id: "scene-3",
    title: "Profile Photo & Professional Avatars",
    card: "Profile Photo & Professional Avatars",
    beats: {
      intro:
        "Let's start with your picture. Right now, Daniel has no photo, so Retentia shows his initials instead. " +
        "Notice the small camera icon on the badge in the top right corner. It's a gentle reminder that a photo hasn't been added yet.",
      pick:
        "The quickest option is to pick one of the ready-made professional avatars. There's a set of male and a set of female illustrations. " +
        "Daniel picks this one. It saves the moment you click, so there's no separate save button, and the preview updates straight away.",
      header:
        "Now look at the top right corner. The new avatar has already replaced the initials, and it will appear everywhere Daniel goes in Retentia.",
      upload:
        "If you'd rather use your own headshot, select Choose image. Retentia accepts J P G, P N G, and WebP pictures, up to two megabytes in size. " +
        "And if you ever change your mind, Remove photo takes you back to your initials.",
    },
  },
  {
    id: "scene-4",
    title: "Personal & Employment Details",
    card: "Personal & Employment Details",
    beats: {
      intro:
        "Next is the Personal and Employment Details card. Every field on this card is optional. " +
        "Fill in only what you're comfortable sharing, and you can come back and change it at any time.",
      designation:
        "First, Employee Designation. This is simply your job title. Daniel enters Head of Customer Success. " +
        "His title will also show up under his name, in the top right corner.",
      joining:
        "Employee Joining Date is the day you started with the company. Daniel enters March fifteenth, twenty twenty-one.",
      dob:
        "Date of Birth works the same way. Retentia won't accept a date in the future. " +
        "And for privacy, the activity log only records that this date was changed, never the date itself.",
      gender:
        "Gender is a short list. Daniel chooses Male. Non-binary, and Prefer not to say, are always there too.",
      country:
        "For Location, open the country list. The most common countries are pinned at the top, with every other country listed alphabetically below. " +
        "Daniel picks the United States.",
      manager:
        "Now look at Reporting Manager. This box is grey because it's locked: Daniel can see it, but he can't change it. " +
        "Daniel sits at the very top of Acme's structure, so it reads Top of hierarchy. For everyone else, it shows the person they report to.",
      locked:
        "Who reports to whom, your email address, and your role and permissions are all managed by a Company Admin, from the Users and Access screen. " +
        "Keeping them locked here protects your company's structure, and makes sure nobody can give themselves extra access.",
      save:
        "Daniel selects Save details. A green message confirms the profile was saved. " +
        "And in the top right corner, his new job title and a small U S country tag now appear under his name.",
    },
  },
  {
    id: "scene-5",
    title: "Updating Your Password & Universal Access",
    card: "Updating Your Password & Universal Access",
    beats: {
      intro:
        "Finally, the Change Password card. First, Daniel types his current password. This proves it's really him making the change.",
      rules:
        "As he types a new password, watch the checklist underneath. Each rule turns green the moment it's met: " +
        "at least eight characters, one capital letter, one number, and one special character, such as an at sign or an exclamation mark.",
      submit:
        "With all four rules green, Daniel selects Update password, and Retentia confirms the change. The next time he signs in, he'll use his new password.",
      universal:
        "And that's My Profile. Whether you're a Company Admin like Daniel, a department leader, or an everyday team member, " +
        "you manage your profile, your photo, and your password in exactly the same way. Just select the round badge in the top right corner, whenever you need it.",
    },
  },
];

/** Text actually sent to the voice: small pronunciation fixes only. */
export const ttsText = (s) => s.replace(/\bWebP\b/g, "Web P");
