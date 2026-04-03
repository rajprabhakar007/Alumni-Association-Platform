import React from "react";
import { currentUser } from "../lib/data";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
// import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import {
  Briefcase,
  Download,
  GraduationCap,
  Mail,
  MapPin,
  Pencil,
  Phone,
} from "lucide-react";

import AppLayout from "../app_layout";

const ProfilePage = () => {
  const user = currentUser;

  return (
    <AppLayout>
    <div className="container mx-auto p-0">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* LEFT SECTION */}
        <div className="w-full lg:w-1/3 space-y-8">
          {/* PROFILE CARD */}
          <Card>
            <CardContent className="pt-6 flex flex-col items-center text-center">
              <Avatar className="w-24 h-24 mb-4 border-4 border-primary/50 shadow-lg">
                <AvatarImage
                  src={user.avatarUrl}
                  alt={user.name}
                  data-ai-hint="profile person"
                />
                <AvatarFallback>
                  {user.name.charAt(0)}
                </AvatarFallback>
              </Avatar>

              <h1 className="text-2xl font-bold">{user.name}</h1>
              <p className="text-muted-foreground">{user.branch}</p>
              <p className="text-sm text-muted-foreground">
                Batch of {user.batch}
              </p>

              {/* <Badge
                className="mt-2 capitalize"
                variant={user.role === "alumni" ? "default" : "secondary"}
              >
                {user.role}
              </Badge> */}

              <Button className="mt-4 w-full">
                <Pencil className="mr-2 h-4 w-4" />
                Edit Profile
              </Button>
            </CardContent>
          </Card>

          {/* CONTACT INFO */}
          <Card>
            <CardHeader>
              <CardTitle>Contact Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span>{user.email}</span>
              </div>

              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span>+91 98765 43210</span>
              </div>

              <div className="flex items-center gap-3">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span>{user.location}</span>
              </div>
            </CardContent>
          </Card>

          {/* RESUME */}
          <Card>
            <CardHeader>
              <CardTitle>Resume</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Keep your resume updated for job applications.
              </p>

              <Button className="w-full" variant="outline">
                <Download className="mr-2 h-4 w-4" />
                Download Resume
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT SECTION */}
        <div className="w-full lg:w-2/3 space-y-8">
          {/* ABOUT */}
          <Card>
            <CardHeader>
              <CardTitle>About Me</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">{user.bio}</p>
            </CardContent>
          </Card>

          {/* SKILLS */}
          <Card>
            <CardHeader>
              <CardTitle>Skills</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {/* {user.skills.map((skill) => (
                <Badge key={skill} variant="secondary">
                  {skill}
                </Badge>
              ))} */}
            </CardContent>
          </Card>

          {/* EXPERIENCE */}
          {user.experience.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Experience</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {user.experience.map((exp, index) => (
                  <div key={index} className="flex gap-4">
                    <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-muted flex items-center justify-center">
                      <Briefcase className="w-6 h-6 text-muted-foreground" />
                    </div>
                    <div>
                      <h3 className="font-semibold">{exp.title}</h3>
                      <p className="text-sm text-muted-foreground">
                        {exp.company}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {exp.duration}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* EDUCATION */}
          <Card>
            <CardHeader>
              <CardTitle>Education</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {user.education.map((edu, index) => (
                <div key={index} className="flex gap-4">
                  <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-muted flex items-center justify-center">
                    <GraduationCap className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{edu.institution}</h3>
                    <p className="text-sm text-muted-foreground">
                      {edu.degree}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Graduated: {edu.year}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
    </AppLayout>
  );
};

export default ProfilePage;