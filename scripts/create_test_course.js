(async () => {
  try {
    const projectId = "wowrkxewnegoyvofpdkv";
    const publicAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Indvd3JreGV3bmVnb3l2b2ZwZGt2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM2NTEyNzksImV4cCI6MjA3OTIyNzI3OX0.4gxsn6eTVsov0tXKuACMDYZ6mle-GXOknKOIMdaH4x8";

    const pad = (n) => n.toString().padStart(2, '0');
    const now = new Date();
    const startDate = new Date(now.getTime() + 2 * 60 * 1000); // +2 minutes
    const endDate = new Date(now.getTime() + 62 * 60 * 1000); // +62 minutes
    const startTime = `${pad(startDate.getHours())}:${pad(startDate.getMinutes())}`;
    const endTime = `${pad(endDate.getHours())}:${pad(endDate.getMinutes())}`;

    const dayMap = ['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
    const selectedDay = dayMap[startDate.getDay()];

    const body = {
      professorId: 'prof_test_auto',
      name: `AutoTest ${Date.now()}`,
      schedule: `${selectedDay} ${startTime}-${endTime}`,
      location: 'Salle Test',
      yearLevel: '1',
      schoolYear: '2024-2025',
      group: 'G1',
      filiere: 'Informatique',
      recursiveDays: [selectedDay],
      startTime: startTime,
      endTime: endTime,
    };

    console.log('Creating test course with payload:', body);

    const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-c5127dd1/course`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${publicAnonKey}`
      },
      body: JSON.stringify(body)
    });

    const data = await res.json();
    console.log('Response status:', res.status);
    console.log(JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('Error creating test course:', err);
    process.exit(1);
  }
})();
