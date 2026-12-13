package com.shopeasy.shopeasy;

import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class PasswordHashGenerator implements CommandLineRunner {

    @Override
    public void run(String... args) {

        BCryptPasswordEncoder encoder =
                new BCryptPasswordEncoder();
        String hash = encoder.encode("Customer@123");

        System.out.println("NEW PASSWORD HASH: " + hash);
    }
}