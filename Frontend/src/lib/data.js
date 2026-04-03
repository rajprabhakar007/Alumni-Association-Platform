export const users = [
  {
    id: 'user-1',
    name: 'Priya Sharma',
    role: 'alumni',
    batch: '2010',
    branch: 'Computer Science',
    location: 'Bengaluru',
    industry: 'Software Development',
    bio: 'Senior Software Engineer at a leading tech company. Passionate about mentoring and building scalable systems.',
    experience: [
      { title: 'Senior Software Engineer', company: 'Innovate Corp', duration: '2018 - Present' },
      { title: 'Software Engineer', company: 'Tech Solutions', duration: '2014 - 2018' },
    ],
    education: [
      { institution: 'Engineering College', degree: 'B.Tech in Computer Science', year: '2010' },
    ],
    avatarUrl: 'https://picsum.photos/100/100?random=1',
    email: 'priya.sharma@example.com',
    profileSummary: 'Priya Sharma, a 2010 Computer Science graduate, is a Senior Software Engineer at Innovate Corp in Bengaluru. She specializes in scalable systems and is keen on mentoring young engineers.',
    skills: ['Java', 'Spring Boot', 'Microservices', 'AWS'],
  },
  {
    id: 'user-2',
    name: 'Amit Singh',
    role: 'alumni',
    batch: '2012',
    branch: 'Mechanical Engineering',
    location: 'Mumbai',
    industry: 'Automotive',
    bio: 'Product Manager in the automotive sector, focusing on electric vehicle technology.',
    experience: [
      { title: 'Product Manager', company: 'AutoFuture', duration: '2017 - Present' },
      { title: 'Design Engineer', company: 'MechWorks', duration: '2012 - 2017' },
    ],
    education: [
      { institution: 'Engineering College', degree: 'B.Tech in Mechanical Engineering', year: '2012' },
    ],
    avatarUrl: 'https://picsum.photos/100/100?random=2',
    email: 'amit.singh@example.com',
    profileSummary: 'Amit Singh, a 2012 Mechanical Engineering alumnus, is a Product Manager at AutoFuture in Mumbai. He is an expert in electric vehicle technology and product development.',
    skills: ['Product Management', 'EV Technology', 'CAD', 'Team Leadership'],
  },
  {
    id: 'user-3',
    name: 'Sneha Reddy',
    role: 'alumni',
    batch: '2015',
    branch: 'Electronics & Communication',
    location: 'Hyderabad',
    industry: 'VLSI Design',
    bio: 'VLSI Design Engineer with a focus on low-power chip design. Co-founder of a semiconductor startup.',
    experience: [
      { title: 'Co-founder & Lead Engineer', company: 'ChipZen', duration: '2019 - Present' },
      { title: 'ASIC Design Engineer', company: 'CoreTronics', duration: '2015 - 2019' },
    ],
    education: [
      { institution: 'Engineering College', degree: 'B.Tech in ECE', year: '2015' },
    ],
    avatarUrl: 'https://picsum.photos/100/100?random=3',
    email: 'sneha.reddy@example.com',
    profileSummary: 'Sneha Reddy, from the 2015 ECE batch, is the co-founder of ChipZen in Hyderabad. Her expertise lies in VLSI and low-power ASIC design, making her a leader in the semiconductor industry.',
    skills: ['VLSI', 'ASIC', 'Verilog', 'SystemVerilog', 'Entrepreneurship'],
  },
  {
    id: 'user-4',
    name: 'Vikram Mehta',
    role: 'alumni',
    batch: '2008',
    branch: 'Civil Engineering',
    location: 'Delhi',
    industry: 'Construction',
    bio: 'Project Director for large-scale infrastructure projects. Specialist in sustainable construction.',
    experience: [
      { title: 'Project Director', company: 'InfraBuilders', duration: '2016 - Present' },
      { title: 'Senior Civil Engineer', company: 'UrbanConstruct', duration: '2008 - 2016' },
    ],
    education: [
      { institution: 'Engineering College', degree: 'B.Tech in Civil Engineering', year: '2008' },
    ],
    avatarUrl: 'https://picsum.photos/100/100?random=4',
    email: 'vikram.mehta@example.com',
    profileSummary: 'Vikram Mehta, a Civil Engineer from the class of 2008, is a Project Director at InfraBuilders in Delhi. He has extensive experience in managing large infrastructure projects with a focus on sustainability.',
    skills: ['Project Management', 'Sustainable Construction', 'AutoCAD', 'Structural Engineering'],
  },
  {
    id: 'user-5',
    name: 'Anjali Desai',
    role: 'student',
    batch: '2025',
    branch: 'Computer Science',
    location: 'Pune',
    industry: 'FinTech',
    bio: 'Final year Computer Science student interested in FinTech and Blockchain. Actively looking for internships.',
    experience: [],
    education: [
      { institution: 'Engineering College', degree: 'B.Tech in Computer Science', year: '2025 (Expected)' },
    ],
    avatarUrl: 'https://picsum.photos/100/100?random=5',
    email: 'anjali.desai@example.com',
    profileSummary: 'Anjali Desai is a final year Computer Science student (Batch of 2025) with a strong interest in FinTech and Blockchain technologies. She is skilled in Python and smart contract development and is seeking an internship to apply her knowledge in a real-world setting.',
    skills: ['Python', 'Solidity', 'Blockchain', 'Data Structures', 'Algorithms'],
  },
];

export const currentUser = users.find(u => u.role === 'student');
export const alumni = users.filter(u => u.role === 'alumni');

export const jobs = [
  { id: 'job-1', title: 'Frontend Developer', company: 'WebWeavers', location: 'Remote', industry: 'Software Development', type: 'Full-time', description: 'Seeking a React developer to build beautiful and responsive user interfaces.', postedBy: 'Priya Sharma' },
  { id: 'job-2', title: 'Mechanical Design Intern', company: 'AutoFuture', location: 'Mumbai', industry: 'Automotive', type: 'Internship', description: 'Internship opportunity for students passionate about EV design and development.', postedBy: 'Amit Singh' },
  { id: 'job-3', title: 'ASIC Verification Engineer', company: 'ChipZen', location: 'Hyderabad', industry: 'VLSI Design', type: 'Full-time', description: 'Join our startup to work on cutting-edge semiconductor verification.', postedBy: 'Sneha Reddy' },
  { id: 'job-4', title: 'Structural Engineer', company: 'InfraBuilders', location: 'Delhi', industry: 'Construction', type: 'Part-time', description: 'Part-time role for an experienced structural engineer for project reviews.', postedBy: 'Vikram Mehta' },
];

export const events = [
  { id: 'event-1', title: 'Annual Alumni Meet 2024', date: '2024-12-15', location: 'College Auditorium', description: 'The grand annual gathering of alumni from all batches. A day of networking, nostalgia, and fun.', type: 'upcoming' },
  { id: 'event-2', title: 'Tech Talk: AI in Modern Engineering', date: '2024-11-20', location: 'Online Webinar', description: 'A webinar featuring industry experts from our alumni network discussing the impact of AI.', type: 'upcoming' },
  { id: 'event-3', title: 'Batch of 2014 - 10 Year Reunion', date: '2024-10-05', location: 'Campus Lawns', description: 'A special reunion for the batch of 2014 to celebrate a decade of graduation.', type: 'past' },
  { id: 'event-4', title: 'Startup Founders Meetup', date: '2024-09-01', location: 'Bengaluru Chapter Office', description: 'An exclusive event for alumni founders and aspiring entrepreneurs to connect and collaborate.', type: 'past' },
];
