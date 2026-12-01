-- University database: departments, announcements, administrator account.
-- All data below is fictional.

CREATE TABLE departments (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT
);

CREATE TABLE announcements (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(50) NOT NULL DEFAULT 'Campus' CHECK (category IN ('Campus', 'Academic', 'Events')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL
);


-- Departments (the names match the pictures in frontend/img/dept/)
INSERT INTO departments (name, description) VALUES
('Biology', 'The Biology Department focuses on the study of living organisms and their environment. Students explore cell biology, genetics, microbiology and ecology.'),
('Chemistry', 'The Chemistry Department studies the composition, properties and reactions of different substances. Students learn organic and inorganic chemistry through lessons and laboratory work.'),
('Computer Science', 'The Computer Science Department focuses on programming, software development, databases and computer networks, helping students build modern technical skills.'),
('Languages', 'The Languages Department helps students improve their English and French through grammar, literature, writing, speaking and translation.'),
('Mathematics', 'The Mathematics Department covers algebra, calculus, geometry and statistics while developing logical thinking and problem-solving skills.'),
('Medicine', 'The Medicine Department focuses on the human body, anatomy, diseases and medical sciences, preparing students for careers in healthcare.'),
('Physics', 'The Physics Department explores the laws of nature through mechanics, electricity, magnetism, optics and practical experiments.');


-- Announcements (oldest first, with explicit dates)
INSERT INTO announcements (title, content, category, created_at) VALUES
('Start of the Academic Year', 'The new academic year begins on 15 September. Students are invited to complete their registration before classes start.', 'Academic', '2026-09-01 09:00:00+01'),
('Open Day', 'The university welcomes future students on Saturday, 12 October. Come and discover our departments, academic programs and campus facilities.', 'Events', '2026-10-01 09:00:00+01'),
('Scholarships in France', 'Scholarship applications for students wishing to continue their studies in France are now open. Applications must be submitted before 30 November.', 'Academic', '2026-11-05 09:00:00+01'),
('Exams', 'First-semester examinations will begin in January. Students are invited to check the examination schedule.', 'Academic', '2026-11-10 09:00:00+01'),
('University Residence', 'Applications for the university residence are now open. Students can submit their accommodation requests to the administration.', 'Campus', '2026-11-12 09:00:00+01'),
('Cloud Computing Conference', 'A conference on cloud computing will take place in Amphitheatre A.', 'Events', '2026-11-15 09:00:00+01'),
('Company Internships', 'Master''s students can now submit their internship applications.', 'Academic', '2026-11-18 09:00:00+01'),
('Library', 'New opening hours: 8:00 AM to 6:00 PM, Sunday to Thursday.', 'Campus', '2026-11-20 09:00:00+01');


-- Create the administrator after the schema is installed:
-- python create_admin.py

CREATE INDEX announcements_created_at_idx ON announcements (created_at DESC);
