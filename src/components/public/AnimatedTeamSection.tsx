"use client";

import * as React from "react";
import { motion, useAnimation, type Variants } from "framer-motion";
import { useInView } from "react-intersection-observer";
import { cn } from "@/lib/utils";

export interface TeamMember {
  name: string;
  image: string;
}

export interface AnimatedTeamSectionProps {
  title: string;
  description: string;
  members: TeamMember[];
  className?: string;
}

const getCardState = (index: number, total: number) => {
  const centerIndex = (total - 1) / 2;
  const distanceFromCenter = index - centerIndex;

  const spread = total > 4 ? 54 : 76;
  const x = distanceFromCenter * spread;
  const y = Math.abs(distanceFromCenter) * -30;
  const rotate = distanceFromCenter * 12;

  return { x, y, rotate };
};

const AnimatedTeamSection = React.forwardRef<
  HTMLElement,
  AnimatedTeamSectionProps & React.ComponentPropsWithoutRef<"section">
>(({ title, description, members, className, ...props }, ref) => {
  const controls = useAnimation();
  const [inViewRef, inView] = useInView({
    triggerOnce: true,
    threshold: 0.2,
  });

  React.useEffect(() => {
    if (inView) {
      controls.start("visible");
    }
  }, [controls, inView]);

  const containerVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, scale: 0.5, x: 0, y: 0, rotate: 0 },
    visible: (i: number) => ({
      opacity: 1,
      scale: 1,
      x: getCardState(i, members.length).x,
      y: getCardState(i, members.length).y,
      rotate: getCardState(i, members.length).rotate,
      transition: {
        type: "spring" as const,
        stiffness: 120,
        damping: 12,
      },
    }),
  };

  return (
    <section
      ref={ref}
      className={cn("w-full overflow-hidden py-20 lg:py-28", className)}
      {...props}
    >
      <div className="mx-auto flex max-w-[var(--public-max-width)] flex-col items-center px-4 text-center sm:px-6">
        <h2 className="mb-3 text-3xl font-bold tracking-tight text-foreground md:text-5xl">
          {title}
        </h2>
        <p className="max-w-3xl text-muted-foreground md:text-xl">{description}</p>

        <motion.div
          ref={inViewRef}
          className="relative mt-20 flex items-center justify-center"
          style={{ minHeight: "250px" }}
          variants={containerVariants}
          initial="hidden"
          animate={controls}
        >
          {members.map((member, index) => (
            <motion.div
              key={`${member.name}-${index}`}
              className="absolute h-28 w-28 overflow-hidden rounded-xl border-2 border-background shadow-lg md:h-36 md:w-36 lg:h-44 lg:w-44"
              custom={index}
              variants={itemVariants}
              style={{
                zIndex: members.length - Math.abs(index - (members.length - 1) / 2),
              }}
              whileHover={{
                scale: 1.1,
                zIndex: 99,
                transition: { type: "spring" as const, stiffness: 300, damping: 20 },
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={member.image} alt={member.name} className="h-full w-full object-cover" />
            </motion.div>
          ))}
        </motion.div>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        Representative stock portraits for illustration. These are not Packntry employee photos.
      </p>
    </section>
  );
});

AnimatedTeamSection.displayName = "AnimatedTeamSection";

export { AnimatedTeamSection };
