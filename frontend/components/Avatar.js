// next image
import Image from "next/image";


const Avatar = () => {
  return (
    <div className="flex xl:max-w-none items-center justify-center">
      <Image
        src={'/avatar.png'}
        width={500}
        height={500}
        alt='Avatar illustration'
        priority
        className="w-[200px] sm:w-[250px] md:w-[280px] lg:w-[380px] xl:w-[500px] h-auto object-contain"
      />
    </div>
  );
};

export default Avatar;