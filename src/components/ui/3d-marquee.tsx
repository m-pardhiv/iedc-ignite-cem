import React from "react";
import { cn } from "@/lib/utils";

export const ThreeDMarquee = ({
  images,
  className,
}: {
  images: string[];
  className?: string;
}) => {
  // Helper to shuffle an array
  const shuffle = (array: string[]) => {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  // 5 columns, each with shuffled images to look random
  const col1 = [...shuffle(images), ...shuffle(images)];
  const col2 = [...shuffle(images), ...shuffle(images)];
  const col3 = [...shuffle(images), ...shuffle(images)];
  const col4 = [...shuffle(images), ...shuffle(images)];
  const col5 = [...shuffle(images), ...shuffle(images)];

  const cols = [col1, col2, col3, col4, col5];

  return (
    <>
      <style>{`
        @keyframes scroll-up {
          0%   { transform: translateY(0); }
          100% { transform: translateY(-50%); }
        }
        @keyframes scroll-down {
          0%   { transform: translateY(-50%); }
          100% { transform: translateY(0); }
        }
        .marquee-up {
          animation: scroll-up 30s linear infinite;
        }
        .marquee-down {
          animation: scroll-down 36s linear infinite;
        }
      `}</style>

      <div
        className={cn(
          "relative h-[600px] overflow-hidden",
          className
        )}
      >
        {/* 3D perspective wrapper */}
        <div
          style={{
            perspective: "1000px",
            perspectiveOrigin: "50% 50%",
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              transform: "translateY(0%) rotateX(45deg) rotateZ(-25deg) scale(1)",
              transformStyle: "preserve-3d",
              display: "flex",
              gap: "24px",
              width: "150vw",
              maxWidth: "2000px",
              alignItems: "flex-start",
            }}
          >
            {cols.map((colImages, colIdx) => (
              <div
                key={colIdx}
                style={{ flex: "1", minWidth: "150px", maxWidth: "300px", overflow: "hidden" }}
              >
                <div
                  className={colIdx % 2 === 0 ? "marquee-up" : "marquee-down"}
                  style={{ display: "flex", flexDirection: "column", gap: "12px" }}
                >
                  {colImages.map((src, i) => (
                    <img
                      key={i}
                      src={src}
                      alt=""
                      style={{
                        width: "100%",
                        aspectRatio: "3/4",
                        objectFit: "cover",
                        borderRadius: "12px",
                        border: "2px solid #1E293B",
                        boxShadow: "4px 4px 0 #1E293B",
                        display: "block",
                      }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Fade edges */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(to bottom, #FFFDF5 5%, transparent 20%, transparent 80%, #FFFDF5 95%), linear-gradient(to right, #FFFDF5 2%, transparent 15%, transparent 85%, #FFFDF5 98%)",
            pointerEvents: "none",
          }}
        />
      </div>
    </>
  );
};
