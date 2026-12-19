// Starter questions shown before the first message. They follow the profile the visitor
// picked on the Netflix-style landing page, so the first thing they see is relevant to them.
// Every chip sends a complete question: the backend answers some of them (resume, contact)
// instantly with real links instead of calling the model.

export function startersFor(profileKey, name) {
  const byProfile = {
    personal: [
      { label: 'About',        message: `Tell me about ${name}` },
      { label: 'Achievements', message: `What are ${name}'s achievements?` },
      { label: 'Education',    message: `What is ${name}'s educational background?` },
      { label: 'Resume',       message: `Can I see ${name}'s resume?` },
    ],
    fullstack: [
      { label: 'Projects',   message: `What full-stack projects has ${name} built?` },
      { label: 'Stack',      message: `What backend and database technologies does ${name} use?` },
      { label: 'Experience', message: `Tell me about ${name}'s internship` },
      { label: 'Contact',    message: `How can I contact ${name}?` },
    ],
    // Recruiters on the CV page. "Resume" and "Contact" are answered instantly by the backend.
    cv: [
      { label: 'Best projects', message: `Which of ${name}'s projects are the strongest, and why?` },
      { label: 'Backend',       message: `What backend experience does ${name} have?` },
      { label: 'Resume',        message: `Can I see ${name}'s resume?` },
      { label: 'Contact',       message: `How can I contact ${name}?` },
    ],
    aiml: [
      { label: 'AI projects', message: `What AI and ML projects has ${name} built?` },
      { label: 'Frameworks',  message: `Which ML frameworks and libraries does ${name} use?` },
      { label: 'LLMs & RAG',  message: `Has ${name} worked with LLMs or retrieval-augmented generation?` },
      { label: 'Contact',     message: `How can I contact ${name}?` },
    ],
  };

  return byProfile[profileKey] ?? [
    { label: 'Projects', message: `What projects has ${name} built?` },
    { label: 'Skills',   message: `What are ${name}'s main skills?` },
    { label: 'Contact',  message: `How can I contact ${name}?` },
    { label: 'About me', message: `Tell me about ${name}` },
  ];
}
